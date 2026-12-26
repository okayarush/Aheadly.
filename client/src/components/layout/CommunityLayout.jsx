import React from 'react';
import styled from 'styled-components';
import { Link, NavLink } from 'react-router-dom';
import { FiHome, FiMessageSquare, FiHeart, FiUsers, FiUser } from 'react-icons/fi';
import { C } from '../../cue/tokens';
import Logo from '../../cue/Logo';

const Wrap = styled.div`min-height: 100%; background: ${C.cream}; color: ${C.ink}; padding-bottom: 88px; @media (min-width: 801px) { padding-bottom: 40px; }`;
const Bar = styled.div`display: flex; align-items: center; justify-content: space-between; gap: 20px; height: 64px; padding: 0 28px; border-bottom: 1px solid ${C.line}; background: ${C.cream}; position: sticky; top: 0; z-index: 90; > a:last-child { font-size: 14px; font-weight: 700; color: ${C.ink}; padding: 12px 0; text-underline-offset: 4px; } @media (max-width: 800px) { padding: 0 16px; }`;
const Nav = styled.nav`
  display: flex; a { min-height: 44px; padding: 0 16px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 15px; font-weight: 700; color: ${C.ink}; text-decoration: none; transition: background 140ms, color 140ms; svg { width: 18px; height: 18px; } } a:hover { background: ${C.cream2}; } a.active { background: ${C.ink}; color: ${C.cream}; svg { color: ${C.orange}; } }
  @media (max-width: 800px) { position: fixed; left: 0; right: 0; bottom: 0; background: ${C.cream}; border-top: 2px solid ${C.ink}; padding-bottom: env(safe-area-inset-bottom); z-index: 100; a { flex: 1 1 0; min-width: 0; flex-direction: column; gap: 4px; min-height: 62px; padding: 0 2px; font-size: 12px; svg { width: 21px; height: 21px; } } }`;

const ITEMS = [['Home', FiHome, '/community'], ['Report', FiMessageSquare, '/community-sanitation'], ['Health', FiHeart, '/community-symptoms'], ['Wards', FiUsers, '/leaderboard'], ['Profile', FiUser, '/health-passport']];

export default function CommunityLayout({ children }) {
  return (
    <Wrap>
      <Bar>
        <Link to="/" aria-label="CUE home"><Logo height={24} /></Link>
        <Nav aria-label="Community">{ITEMS.map(([t, I, to]) => <NavLink key={to} to={to} end={to === '/community'}><I aria-hidden="true" />{t}</NavLink>)}</Nav>
        <Link to="/">Change role</Link>
      </Bar>
      {children}
    </Wrap>
  );
}
