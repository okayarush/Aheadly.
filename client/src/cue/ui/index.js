import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import styled, { css, keyframes } from 'styled-components';
import { FiX } from 'react-icons/fi';
import { C, RISK, FONT } from '../tokens';
import { T } from '../theme';

export const Micro = styled.div`font-size: 12px; font-weight: 600; line-height: 1.4; color: ${(p) => (p.$ink ? C.greyInk : T.grey)};`;

const variants = {
  primary: css`background: ${T.btn}; color: #fff; border-color: ${T.btn}; &:hover:not(:disabled) { background: ${T.btnHover}; border-color: ${T.btnHover}; }`,
  ink: css`background: ${T.strong}; color: #fff; border-color: ${T.strong}; &:hover:not(:disabled) { background: ${C.ink3}; }`,
  line: css`background: ${T.surface}; color: ${T.ink}; border-color: ${T.edge}; &:hover:not(:disabled) { background: ${T.fill}; border-color: ${T.ink}; }`,
  danger: css`background: #A3271D; color: #fff; border-color: #A3271D; &:hover:not(:disabled) { background: #8E2018; border-color: #8E2018; }`,
  lineInk: css`background: transparent; color: #fff; border-color: ${C.greyInk}; &:hover:not(:disabled) { background: ${C.ink3}; }`,
};
export const Button = styled.button`
  && {
    font: 600 14px/1.3 ${T.font}; border: 1px solid; border-radius: var(--t-r, 4px); cursor: pointer;
    min-height: 40px; padding: 8px 16px; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    width: ${(p) => (p.$block ? '100%' : 'auto')}; text-decoration: none; text-align: center; transition: background 120ms, border-color 120ms, transform 160ms;
    &:active:not(:disabled) { transform: scale(var(--t-press, 1)); }
    & > svg { flex-shrink: 0; }
    &:disabled { opacity: .55; cursor: not-allowed; }
    @media (pointer: coarse) { min-height: 44px; }
    ${(p) => variants[p.$v || 'primary']}
  }
`;
export const IconButton = styled.button`
  && { width: 40px; height: 40px; padding: 0; border: 0; border-radius: var(--t-r, 4px); cursor: pointer; flex-shrink: 0; display: inline-grid; place-items: center; background: transparent; color: ${(p) => (p.$ink ? C.cream : T.ink)}; transition: background 120ms;
    &:hover { background: ${(p) => (p.$ink ? C.ink3 : T.line)}; } @media (pointer: coarse) { width: 44px; height: 44px; } }
`;

const Tag = styled.span`display: inline-flex; align-items: center; font-size: 12px; font-weight: 600; line-height: 1.3; white-space: nowrap; padding: 2px 7px; border-radius: var(--t-tag-r, 3px); color: ${(p) => (p.$ink ? C.cream : T.grey)}; border: 1px solid ${(p) => (p.$ink ? C.inkLine : T.line)}; background: ${(p) => (p.$ink ? C.ink2 : T.fill)};`;
// Every simulated or authored figure sits next to one of these.
// keep: stays visible in demo mode, for screens where a mistake could put someone at risk.
export const IllustrativeTag = ({ ink, children = 'Illustrative', title, keep }) => <Tag data-fine={keep ? undefined : ''} $ink={ink} title={title || 'Demonstration data. Not a live municipal record.'}>{children}</Tag>;

const Badge = styled.span`display: inline-flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; line-height: 1.3; white-space: nowrap; color: ${T.ink}; background: ${T.surface}; border: 1px solid ${T.line}; border-radius: var(--t-r, 3px); padding: 2px 8px 2px 6px; i { width: 10px; height: 10px; border-radius: 2px; background: ${(p) => p.$c}; box-shadow: inset 0 0 0 1px rgba(22,40,58,.35); }`;
// Status is always written out. The square repeats the map colour.
export const RiskBadge = ({ level = 'LOW', children }) => { const r = RISK[level] || RISK.LOW; return <Badge $c={r.color}><i aria-hidden="true" />{children || r.word}</Badge>; };

export const NumberTicker = ({ value }) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</span>;

const sweep = keyframes`0% { opacity: .35 } 50% { opacity: .9 } 100% { opacity: .35 }`;
export const Skeleton = styled.div`
  height: ${(p) => p.$h || 16}px; width: ${(p) => p.$w || '100%'}; background: ${(p) => (p.$ink ? C.ink3 : T.line)};
  animation: ${sweep} 1.6s ease-in-out infinite;
`;

const Scrim = styled.div`
  position: fixed; inset: 0; z-index: 9000; background: var(--t-scrim, rgba(22,40,58,.55)); animation: var(--t-scrim-anim, none); display: grid; place-items: ${(p) => (p.$top ? 'start center' : 'center')};
  padding: ${(p) => (p.$top ? '12vh 16px 16px' : '16px')}; overflow-y: auto; font-family: ${T.font};
`;
const Sheet = styled.div`
  width: 100%; max-width: ${(p) => p.$w || 560}px; outline: none; position: relative; border-radius: var(--t-R, 6px); overflow: hidden; box-shadow: var(--t-sheet-shadow, 0 12px 40px rgba(22,40,58,.28)); animation: var(--t-sheet-anim, none);
  background: ${(p) => (p.$ink ? C.ink2 : T.surface)}; color: ${(p) => (p.$ink ? C.cream : T.ink)};
`;
const Head = styled.div`
  display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 10px 12px 10px 24px;
  border-bottom: 1px solid ${(p) => (p.$ink ? C.inkLine : T.line)};
  h2 { font-size: 18px; font-weight: 600; margin: 8px 0; line-height: 1.35; }
`;

export function Dialog({ open, onClose, title, label, children, width, ink, top, bare }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const el = ref.current;
    const focusables = () => [...el.querySelectorAll('button,a[href],input,select,textarea,[tabindex="0"]')].filter((n) => !n.disabled && n.offsetParent !== null);
    (el.querySelector('[data-autofocus]') || el).focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); }
      if (e.key === 'Tab') {
        const f = focusables();
        if (!f.length) { e.preventDefault(); return; }
        const first = f[0]; const last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('keydown', onKey, true); if (prev && prev.focus) prev.focus(); };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <Scrim $top={top} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Sheet ref={ref} role="dialog" aria-modal="true" aria-label={label || title} tabIndex={-1} $w={width} $ink={ink}>
        {!bare && (
          <Head $ink={ink}>
            <h2>{title}</h2>
            <IconButton $ink={ink} onClick={onClose} aria-label="Close"><FiX size={20} /></IconButton>
          </Head>
        )}
        {children}
      </Sheet>
    </Scrim>,
    document.body
  );
}
