import React from 'react';
import styled from 'styled-components';
import { C } from '../../cue/tokens';

// Thin strip that tells people which portal they are in, and that the data is a demo.
const PORTALS = {
  smc: 'Municipal command',
  hospital: 'Hospital portal',
  community: 'Community portal',
  asha: 'ASHA field portal',
};
const Wrap = styled.div`
  width: 100%; flex-shrink: 0; background: ${C.ink}; color: ${C.cream}; display: flex; align-items: center; justify-content: space-between; gap: 6px 16px; flex-wrap: wrap;
  padding: 8px 24px; font-size: 12px; font-weight: 600; position: relative; z-index: 10;
  b { display: inline-flex; align-items: center; gap: 9px; font-weight: 600; } b::before { content: ''; width: 8px; height: 8px; background: ${C.action}; }
  span { color: ${C.greyInk}; } @media (max-width: 640px) { padding: 8px 16px; }
`;
export default function PortalBanner({ portal = 'smc' }) {
  return <Wrap><b>{PORTALS[portal] || PORTALS.smc}</b><span data-fine>Prototype. Figures are illustrative, not live city data.</span></Wrap>;
}
