import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import styled, { css, keyframes } from 'styled-components';
import { FiX } from 'react-icons/fi';
import { C, RISK, FONT } from '../tokens';
import { useTicker } from '../motion';

export const Micro = styled.div`
  font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; line-height: 1.4;
  color: ${(p) => (p.$ink ? C.greyInk : C.grey)};
`;

const variants = {
  primary: css`background: ${C.orange}; color: ${C.ink}; &:hover:not(:disabled) { background: #FFA733; }`,
  ink: css`background: ${C.ink}; color: ${C.cream}; &:hover:not(:disabled) { background: ${C.ink3}; }`,
  line: css`background: transparent; color: ${C.ink}; box-shadow: inset 0 0 0 1.5px ${C.ink}; &:hover:not(:disabled) { background: ${C.ink}; color: ${C.cream}; }`,
  lineInk: css`background: transparent; color: ${C.cream}; box-shadow: inset 0 0 0 1.5px ${C.inkLine}; &:hover:not(:disabled) { box-shadow: inset 0 0 0 1.5px ${C.cream}; }`,
};
export const Button = styled.button`
  && {
    font: 700 14px/1.2 ${FONT}; letter-spacing: -0.01em; border: 0; border-radius: 0; cursor: pointer;
    min-height: 44px; padding: 12px 18px; display: inline-flex; align-items: center; justify-content: center; gap: 10px;
    width: ${(p) => (p.$block ? '100%' : 'auto')}; text-decoration: none; text-align: center;
    transition: background 160ms, color 160ms, box-shadow 160ms, transform 90ms cubic-bezier(.16,1,.3,1);
    &:active:not(:disabled) { transform: translateY(2px) scale(0.985); }
    & > svg { transition: transform 220ms cubic-bezier(.16,1,.3,1); flex-shrink: 0; }
    &:hover:not(:disabled) > svg:last-child:not(:first-child) { transform: translateX(4px); }
    &:disabled { opacity: .5; cursor: not-allowed; }
    ${(p) => variants[p.$v || 'primary']}
  }
`;
export const IconButton = styled.button`
  && {
    width: 44px; height: 44px; padding: 0; border: 0; border-radius: 0; cursor: pointer; flex-shrink: 0;
    display: inline-grid; place-items: center; background: transparent; color: ${(p) => (p.$ink ? C.cream : C.ink)};
    transition: background 160ms, transform 90ms;
    &:hover { background: ${(p) => (p.$ink ? C.ink3 : C.line)}; }
    &:active { transform: scale(0.92); }
  }
`;

const Tag = styled.span`
  display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; line-height: 1; white-space: nowrap;
  padding: 5px 7px; color: ${(p) => (p.$ink ? C.cream : C.ink)}; border: 1px dashed ${(p) => (p.$ink ? C.greyInk : C.grey)};
  &::before { content: ''; width: 6px; height: 6px; border: 1.5px solid currentColor; }
`;
// Every simulated or authored figure sits next to one of these.
export const IllustrativeTag = ({ ink, children = 'Illustrative', title }) => (
  <Tag $ink={ink} title={title || 'Demo data written for this prototype. Not live city data.'}>{children}</Tag>
);

const Badge = styled.span`
  display: inline-flex; align-items: center; gap: 7px; padding: 5px 9px; font-size: 12px; font-weight: 800; line-height: 1; white-space: nowrap;
  background: ${(p) => p.$c}; color: ${(p) => p.$on};
`;
const Bars = styled.span`
  display: inline-flex; gap: 2px; align-items: flex-end; height: 10px;
  i { width: 3px; background: currentColor; display: block; }
`;
const LEVEL = { LOW: 1, MODERATE: 2, HIGH: 3, CRITICAL: 4 };
export const RiskBadge = ({ level = 'LOW', children }) => {
  const r = RISK[level] || RISK.LOW;
  return (
    <Badge $c={r.color} $on={r.on}>
      {LEVEL[level] && (
        <Bars aria-hidden="true">{[1, 2, 3, 4].map((n) => <i key={n} style={{ height: 1 + n * 2.2, opacity: n <= LEVEL[level] ? 1 : 0.28 }} />)}</Bars>
      )}
      {children || r.word}
    </Badge>
  );
};

export function NumberTicker({ value, ...opts }) {
  const ref = useTicker(value, opts);
  return (
    <>
      <span ref={ref} aria-hidden="true" style={{ fontVariantNumeric: 'tabular-nums' }} />
      <span className="sr-only">{value}</span>
    </>
  );
}

const sweep = keyframes`0% { opacity: .35 } 50% { opacity: .9 } 100% { opacity: .35 }`;
export const Skeleton = styled.div`
  height: ${(p) => p.$h || 16}px; width: ${(p) => p.$w || '100%'}; background: ${(p) => (p.$ink ? C.ink3 : C.line)};
  animation: ${sweep} 1.6s ease-in-out infinite;
`;

const Scrim = styled.div`
  position: fixed; inset: 0; z-index: 9000; background: rgba(20,17,15,.82); display: grid; place-items: ${(p) => (p.$top ? 'start center' : 'center')};
  padding: ${(p) => (p.$top ? '12vh 16px 16px' : '16px')}; overflow-y: auto; font-family: ${FONT};
`;
const Sheet = styled.div`
  width: 100%; max-width: ${(p) => p.$w || 560}px; outline: none; position: relative;
  background: ${(p) => (p.$ink ? C.ink2 : C.cream)}; color: ${(p) => (p.$ink ? C.cream : C.ink)};
`;
const Head = styled.div`
  display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 20px 12px 16px 24px;
  border-bottom: 1px solid ${(p) => (p.$ink ? C.inkLine : C.line)};
  h2 { font-size: 24px; font-weight: 900; letter-spacing: -0.03em; margin: 0; line-height: 1.15; }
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
