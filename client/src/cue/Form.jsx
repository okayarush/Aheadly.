import styled from 'styled-components';
import { C, FONT } from './tokens';

// Large, square form controls for the portals.
export const Field = styled.div`margin-top: 22px; &:first-child { margin-top: 0; } > label, > .label { display: block; font-size: 15px; font-weight: 700; margin-bottom: 8px; }`;
export const Input = styled.input`&& { width: 100%; min-height: 52px; padding: 0 16px; font: 500 17px ${FONT}; color: ${C.ink}; background: #fff; border: 1.5px solid ${C.grey}; border-radius: 0; transition: border-color 140ms; } &&:hover { border-color: ${C.ink}; } &&::placeholder { color: ${C.grey}; opacity: 1; }`;
export const Select = styled(Input).attrs({ as: 'select' })`&& { font-weight: 700; cursor: pointer; }`;
export const Choices = styled.div`display: grid; grid-template-columns: repeat(auto-fill, minmax(${(p) => p.$min || '160px'}, 1fr)); gap: 10px;`;
// Works for buttons (aria-pressed) and for labels wrapping a checkbox or radio.
export const Choice = styled.button`&& { position: relative; min-height: 60px; padding: 14px 16px; display: flex; align-items: center; gap: 12px; text-align: left; font: 700 16px/1.2 ${FONT}; color: ${C.ink}; background: #fff; border: 1.5px solid ${C.grey}; border-radius: 0; cursor: pointer; transition: background 140ms, color 140ms, transform 90ms; } &&:hover { border-color: ${C.ink}; background: ${C.cream2}; } &&:active { transform: scale(.98); } &&[aria-pressed="true"], &&:has(input:checked) { background: ${C.ink}; color: ${C.cream}; border-color: ${C.ink}; } &&:has(input:focus-visible) { outline: 3px solid ${C.orange}; outline-offset: 2px; }
  &::before { content: ''; width: 16px; height: 16px; flex: none; border: 2px solid currentColor; } &[aria-pressed="true"]::before, &:has(input:checked)::before { background: ${C.orange}; border-color: ${C.orange}; } input { position: absolute; opacity: 0; width: 100%; height: 100%; inset: 0; margin: 0; cursor: pointer; }`;
export const Switch = styled.button`&& { width: 100%; min-height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 14px 0; background: none; border: 0; border-top: 1px solid ${C.line}; text-align: left; cursor: pointer; color: ${C.ink}; font: 700 17px/1.25 ${FONT}; } small { display: block; font-size: 15px; font-weight: 500; color: ${C.grey}; margin-top: 3px; }
  i { flex: none; width: 54px; height: 30px; border: 2px solid ${C.ink}; position: relative; transition: background 160ms; } i::before { content: ''; position: absolute; left: 3px; top: 3px; width: 20px; height: 20px; background: ${C.ink}; transition: transform 240ms cubic-bezier(.16,1,.3,1), background 160ms; } &[aria-checked="true"] i { background: ${C.ink}; } &[aria-checked="true"] i::before { transform: translateX(24px); background: ${C.orange}; }`;

// The ward a resident chose on /community. Falls back to the demo ward.
export const savedWard = () => { try { return JSON.parse(localStorage.getItem('aheadly_community_user')).ward || 'Sector-12'; } catch { return 'Sector-12'; } };
