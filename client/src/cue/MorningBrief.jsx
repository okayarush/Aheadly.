import React, { useEffect, useRef } from 'react';
import styled, { css, keyframes } from 'styled-components';
import { FiArrowRight, FiX } from 'react-icons/fi';
import { Dialog, Button, IconButton, IllustrativeTag, RiskBadge, NumberTicker } from './ui';
import { C } from './tokens';
import { WARDS, actionsFor } from './map/wardModel';
import { sound } from './sound';

const slam = keyframes`0% { opacity: 0; transform: translateY(-46px) scale(1.12) } 60% { opacity: 1; transform: translateY(5px) scale(.992) } 100% { opacity: 1; transform: none }`;
const rowIn = keyframes`0% { opacity: 0; transform: translateX(-28px) } 100% { opacity: 1; transform: none }`;
const Card = styled.div`
  background: ${C.cream}; color: ${C.ink}; animation: ${slam} 420ms cubic-bezier(.2,.9,.1,1) both; border-top: 10px solid ${C.orange};
`;
const Top = styled.div`display: flex; align-items: flex-start; justify-content: space-between; padding: 22px 14px 18px 28px; gap: 12px;
  h2 { font-size: clamp(32px, 6vw, 52px); font-weight: 900; letter-spacing: -0.05em; line-height: .95; margin: 0 0 12px; }
  p { font-size: 15px; color: ${C.grey}; display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; }
  @media (max-width: 640px) { padding-left: 18px; }`;
const Row = styled.button`
  && { width: 100%; background: transparent; border-top: 1px solid ${C.line}; padding: 14px 28px; text-align: left; display: grid; grid-template-columns: 84px 1fr auto; gap: 18px; align-items: center; color: ${C.ink};
    animation: ${rowIn} 380ms cubic-bezier(.16,1,.3,1) both; ${(p) => css`animation-delay: ${260 + p.$i * 80}ms;`} transition: background 140ms;
    &:hover { background: ${C.cream2}; }
    @media (max-width: 640px) { padding: 12px 18px; grid-template-columns: 58px 1fr; gap: 12px; & > span:last-child { grid-column: 2; justify-self: start; } } }
  .n { font-size: clamp(36px, 7vw, 50px); font-weight: 900; letter-spacing: -0.06em; line-height: 1; }
  .w { font-size: 13px; font-weight: 600; color: ${C.grey}; display: block; margin-bottom: 2px; }
  .a { font-size: 17px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.25; display: block; }
`;
const Foot = styled.div`padding: 18px 28px 24px; display: flex; flex-wrap: wrap; gap: 10px; border-top: 1px solid ${C.line}; @media (max-width: 640px) { padding: 16px 18px; }`;

export default function MorningBrief({ open, onClose, onPick, onPlan }) {
  const played = useRef(false);
  useEffect(() => { if (open && !played.current) { played.current = true; sound.play('land'); } if (!open) played.current = false; }, [open]);
  const top = WARDS.slice(0, 5);
  const day = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <Dialog open={open} onClose={onClose} label="Morning brief: top five wards" width={720} bare>
      <Card>
        <Top>
          <div>
            <h2>Five wards.<br />One action each.</h2>
            <p>Morning brief, {day} <IllustrativeTag>Illustrative scores</IllustrativeTag></p>
          </div>
          <IconButton onClick={onClose} aria-label="Close brief"><FiX size={20} /></IconButton>
        </Top>
        {top.map((w, i) => (
          <Row key={w.id} $i={i} onClick={() => onPick(w.id)}>
            <span className="n"><NumberTicker value={w.hri} delay={300 + i * 80} duration={600} /></span>
            <span><span className="w">{w.no}{w.label && `, ${w.label}`}</span><span className="a">{(actionsFor(w.id)[0] || {}).name || 'Continue monitoring'}</span></span>
            <RiskBadge level={w.level} />
          </Row>
        ))}
        <Foot>
          <Button data-autofocus onClick={onPlan}>Plan these actions <FiArrowRight /></Button>
          <Button $v="line" onClick={onClose}>Go to the map</Button>
        </Foot>
      </Card>
    </Dialog>
  );
}
