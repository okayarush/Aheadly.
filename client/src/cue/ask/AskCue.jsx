import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { MotionConfig, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { FiArrowUp, FiCheck, FiChevronDown, FiCopy, FiMapPin, FiPhone, FiX } from 'react-icons/fi';
import { C } from '../tokens';
import { T, glass } from '../theme';
import { SPRING } from '../glass';
import { Button, IconButton } from '../ui';
import { NAV } from '../../components/layout/Sidebar';
import useWardData from '../useWardData';
import { wardById, wardNo } from '../map/wardModel';
import AnswerView from './AnswerView';
import { MEASURES, buildData, idOf, localAnswer } from './knowledge';
import { focusWards, takeAsk } from './open';
import { isPresent } from '../present';

const MAP = '/digital-twin';
const PAGES = Object.fromEntries(NAV.flatMap(([, items]) => items.map(([to, label]) => [to, label])));

// On the map the open panel moves over the ward list, so the wards it highlights stay in view.
const Place = styled.div`position: absolute; z-index: 1050; left: ${(p) => (p.$map && p.$open ? 'calc(100% - 392px)' : '256px')}; right: ${(p) => (p.$map ? (p.$open ? 12 : 462) : 12)}px; bottom: ${(p) => (p.$map ? (p.$open ? 12 : 38) : 20)}px; --ask-h: ${(p) => (p.$map ? 'calc(100dvh - 210px)' : 'min(62vh, 640px)')}; --ask-size: ${(p) => (p.$map ? 19 : 21)}px;
  transition: left 460ms cubic-bezier(.2,.9,.25,1), right 460ms cubic-bezier(.2,.9,.25,1), bottom 460ms cubic-bezier(.2,.9,.25,1); @media (prefers-reduced-motion: reduce) { transition: none; }
  display: flex; justify-content: center; pointer-events: none; font-family: var(--t-font); color: ${T.ink}; -webkit-font-smoothing: antialiased;
  @media (max-width: 1024px) { --ask-h: 58dvh; --ask-size: 19px; transition: none; z-index: 1200; left: 8px; right: 8px; bottom: 8px; visibility: ${(p) => (p.$open ? 'visible' : 'hidden')}; } @media print { display: none; }`;
const Shell = styled.section`pointer-events: auto; width: ${(p) => (p.$open ? 600 : 264)}px; max-width: 100%; ${glass} border-radius: 24px; overflow: hidden; transition: width 420ms cubic-bezier(.2,.9,.25,1), background 200ms; ${(p) => p.$open && 'background: var(--t-panel);'} @media (prefers-reduced-motion: reduce) { transition: none; }`;
const Scroll = styled.div`max-height: var(--ask-h); overflow-y: auto; overscroll-behavior: contain; padding: 4px 22px 16px; scrollbar-width: thin; @media (max-width: 640px) { padding: 4px 16px 14px; }`;
const Top = styled.header`display: flex; align-items: center; gap: 8px; padding: 8px 8px 4px 22px; h2 { margin: 0 auto 0 0; font-size: 14px; font-weight: 600; letter-spacing: -.01em; display: flex; align-items: center; gap: 8px; } && .new { min-height: 32px; padding: 0 10px; border-radius: 9px; background: none; color: ${T.action}; font: 500 13px var(--t-font); &:hover { background: ${T.fill}; } } @media (max-width: 640px) { padding-left: 16px; }`;
const Mark = styled.i`display: block; flex: none; width: 10px; height: 10px; background: ${C.orange};`;
const Line = styled.form`display: flex; align-items: flex-end; gap: 8px; padding: 6px; min-height: 52px;
  && textarea { flex: 1; min-width: 0; height: 40px; max-height: 120px; border: 0; background: none; box-shadow: none; resize: none; padding: 9px 4px 9px 12px; font: 400 16px/22px var(--t-font); color: ${T.ink}; } && textarea:focus { outline: none; box-shadow: none; } textarea::placeholder { color: ${T.grey}; opacity: 1; }
  && .go { flex: none; width: 40px; height: 40px; padding: 0; border-radius: 50%; display: grid; place-items: center; background: ${T.btn}; color: #fff; transition: background 140ms, transform 160ms, opacity 140ms; &:hover:not(:disabled) { background: ${T.btnHover}; } &:active:not(:disabled) { transform: scale(.93); } &:disabled { background: ${T.fill}; color: ${T.grey}; } }`;
const Chip = styled.span`flex: none; display: inline-flex; align-items: center; gap: 5px; height: 32px; margin: 4px 0 4px 6px; padding: 0 2px 0 10px; border-radius: 16px; background: ${T.actionSoft}; color: ${T.action}; font-size: 13px; font-weight: 600; && button { width: 28px; height: 28px; padding: 0; display: grid; place-items: center; border-radius: 50%; background: none; color: inherit; }`;
const Opener = styled.button`&& { width: 100%; height: 52px; padding: 0 8px 0 18px; display: flex; align-items: center; gap: 11px; background: none; color: ${T.ink}; font: 500 15px var(--t-font); text-align: left; border-radius: 24px; } &&:focus-visible { outline-offset: -3px; } span { margin-left: auto; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: ${T.btn}; color: #fff; }`;
const Fine = styled.p`&& { margin: 0; padding: 0 16px 9px; text-align: center; font-size: 11px; line-height: 1.35; color: ${T.grey}; }`;

const Old = styled.button`&& { display: block; width: 100%; padding: 7px 0; background: none; color: ${T.grey}; font: 400 14px/1.4 var(--t-font); text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } &&:hover { color: ${T.ink}; }`;
const Turn = styled(motion.article)`padding: 8px 0 4px; .q { font-size: 14px; line-height: 1.4; color: ${T.grey}; overflow-wrap: anywhere; } .a { margin-top: 6px; font-size: var(--ask-size); line-height: 1.32; font-weight: 600; letter-spacing: -.018em; text-wrap: pretty; overflow-wrap: anywhere; }`;
const pulse = keyframes`50% { opacity: .5; }`;
const Wait = styled.div`&& { color: ${T.grey}; } animation: ${pulse} 1.5s ease-in-out infinite; @media (prefers-reduced-motion: reduce) { animation: none; }`;
const Text = styled.div`margin-top: 14px; font-size: 15px; line-height: 1.55; overflow-wrap: anywhere; p + p, ul + p, p + ul { margin-top: 10px; } p { font-size: inherit; line-height: inherit; } ul { padding-left: 18px; } li { margin: 4px 0; }`;
const More = styled.button`&& { display: inline-flex; align-items: center; gap: 4px; margin-top: 12px; min-height: 32px; padding: 0; background: none; color: ${T.action}; font: 500 14px var(--t-font); } svg { transition: transform 200ms; } &[aria-expanded="true"] svg { transform: rotate(180deg); }`;
const Draft = styled.div`margin-top: 16px; border-radius: 14px; background: var(--t-tile); pre { margin: 0; padding: 14px 16px 6px; font: 400 14px/1.55 var(--t-font); white-space: pre-wrap; overflow-wrap: anywhere; } footer { display: flex; justify-content: flex-end; padding: 0 8px 8px; }`;
const Foot = styled.div`margin-top: 16px; font-size: 12px; line-height: 1.4; color: ${T.grey};`;
const Next = styled.div`display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; && button { min-height: 36px; padding: 7px 13px; border-radius: 18px; background: ${T.fill}; color: ${T.ink}; font: 500 13px/1.3 var(--t-font); text-align: left; display: inline-flex; align-items: center; gap: 6px; transition: background 140ms, transform 160ms; } && button:hover { background: ${T.line}; } && button:active { transform: scale(.97); } && button.main { background: ${T.actionSoft}; color: ${T.action}; font-weight: 600; } @media (pointer: coarse) { && button { min-height: 44px; border-radius: 22px; } }`;
const Ideas = styled.div`padding: 6px 0 2px; h3 { font-size: var(--ask-size); font-weight: 600; letter-spacing: -.018em; margin: 0 0 14px; }`;

const bold = (s) => s.split(/\*\*(.+?)\*\*/g).map((x, i) => (i % 2 ? <strong key={i}>{x}</strong> : x));
// Paragraphs, "- " lists and bold. Text only, so nothing from the model is ever treated as HTML.
function Rich({ text }) {
  const out = []; text.split('\n').map((l) => l.trim()).filter(Boolean).forEach((l) => { const li = /^[-•*]\s+(.*)/.exec(l); const last = out[out.length - 1]; if (li && last && last.li) last.li.push(li[1]); else out.push(li ? { li: [li[1]] } : { p: l }); });
  return <Text>{out.map((b, i) => (b.li ? <ul key={i}>{b.li.map((x, j) => <li key={j}>{bold(x)}</li>)}</ul> : <p key={i}>{bold(b.p)}</p>))}</Text>;
}

// Follows its content's height, so the panel grows and shrinks instead of jumping.
function Grow({ children }) {
  const ref = useRef(null); const [h, setH] = useState(0);
  useLayoutEffect(() => { const el = ref.current; const f = () => setH(el.offsetHeight); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  return <motion.div initial={{ height: 0 }} animate={{ height: h }} transition={{ type: 'spring', stiffness: 340, damping: 36 }} style={{ overflow: 'hidden' }}><div ref={ref}>{children}</div></motion.div>;
}

function CopyDraft({ text }) {
  const [state, set] = useState('');
  const copy = async () => { try { await navigator.clipboard.writeText(text); set('done'); } catch { set('failed'); } setTimeout(() => set(''), 2000); };
  return <Draft><pre>{text}</pre><footer><Button type="button" $v="line" onClick={copy}>{state === 'done' ? <FiCheck size={15} aria-hidden="true" /> : <FiCopy size={15} aria-hidden="true" />}<span role="status">{state === 'done' ? 'Copied' : state === 'failed' ? 'Copy failed' : 'Copy'}</span></Button></footer></Draft>;
}

const SOURCE = { data: <>From CUE data.<span data-fine> Demonstration figures, not live.</span></>, general: 'General knowledge, not CUE data.', both: <>CUE <span data-fine>demonstration </span>data and general knowledge.</> };
const waiting = (q, ward) => { const m = q.match(/\b(?:ward|sector)[\s-]*(\d{1,2})\b/i); return m ? `Checking Ward ${m[1].padStart(2, '0')}` : ward && /\b(this|here|it)\b/i.test(q) ? `Checking ${wardNo(ward)}` : /\bwards\b/i.test(q) ? 'Checking all 16 wards' : 'Thinking'; };

function Answer({ turn, tables, onWard, onAsk, onRetry, onMapPage, onShow }) {
  const [more, setMore] = useState(false); const a = turn.a;
  if (!a && !turn.error) return <><div className="q">{turn.q}</div><Wait className="a" role="status">{turn.note || waiting(turn.q, turn.ward)}</Wait></>;
  if (turn.error) return <><div className="q">{turn.q}</div><div className="a">{turn.error === 'busy' ? 'Ask CUE is busy right now.' : 'I can’t reach the answer service.'}</div><Text><p>{turn.error === 'busy' ? 'Wait a minute, then try again.' : 'Until it is back, I can only answer common questions about ward risk and recommended actions.'}</p></Text><Next><button type="button" className="main" onClick={onRetry}>Try again</button></Next></>;
  const layer = MEASURES[a.metric] && MEASURES[a.metric].layer; const canMap = a.wards.length > 0 && !['none', 'hospitals'].includes(a.view);
  return (
    <>
      <div className="q">{turn.q}</div>
      <div className="a">{a.answer}</div>
      {a.urgent && <Button as="a" href="tel:108" style={{ marginTop: 16 }}><FiPhone size={16} aria-hidden="true" />Call 108</Button>}
      <AnswerView a={a} tables={tables} onWard={onWard} />
      {a.draft && <CopyDraft text={a.draft} />}
      {a.detail && (a.urgent ? <Rich text={a.detail} /> : <><More type="button" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Less detail' : 'More detail'}<FiChevronDown size={16} aria-hidden="true" /></More>{more && <Rich text={a.detail} />}</>)}
      {SOURCE[a.source] && <Foot>{a.limited ? 'Limited mode: the answer service is unavailable. ' : ''}{SOURCE[a.source]}{a.unchecked ? ' Some figures here could not be matched to CUE data, so check them.' : ''}</Foot>}
      <Next>
        {canMap && !onMapPage && <button type="button" className="main" onClick={() => onShow(a.wards.map(idOf), layer)}><FiMapPin size={15} aria-hidden="true" />Show on map</button>}
        {canMap && onMapPage && a.wards.length === 1 && a.wards.map(idOf)[0] !== turn.ward && <button type="button" className="main" onClick={() => onWard(idOf(a.wards[0]))}><FiMapPin size={15} aria-hidden="true" />Open Ward {String(a.wards[0]).padStart(2, '0')}</button>}
        {a.followups.map((f) => <button key={f} type="button" onClick={() => onAsk(f)}>{f}</button>)}
      </Next>
    </>
  );
}

export default function AskCue() {
  const { pathname } = useLocation(); const nav = useNavigate(); const tables = useWardData();
  const [open, setOpen] = useState(false); const [text, setText] = useState(''); const [turns, setTurns] = useState([]); const [at, setAt] = useState(-1); const [ward, setWard] = useState(null);
  const input = useRef(null); const opener = useRef(null); const scroll = useRef(null); const current = useRef(null); const abort = useRef(null); const seq = useRef(0);
  const onMap = pathname === MAP; const busy = turns.some((t) => !t.a && !t.error); const wasOpen = useRef(false);
  const live = useRef({}); live.current = { turns, ward, tables, pathname, busy };

  const run = useCallback(async (id, q, w, before) => {
    const { tables: t, pathname: path } = live.current; const put = (x) => setTurns((all) => all.map((y) => (y.id === id ? { ...y, ...x } : y)));
    const control = new AbortController(); abort.current = control; const timer = setTimeout(() => control.abort('timeout'), 75000);
    const body = JSON.stringify({ question: q, data: buildData(t, [q, ...before.slice(-2).map((x) => x.q)].join(' '), w), page: PAGES[path] || '', present: isPresent(), ward: w ? `Ward ${Number(w.slice(-2))}` : '', history: before.filter((x) => x.a).slice(-4).map((x) => ({ q: x.q, a: [x.a.answer, x.a.draft || x.a.detail].filter(Boolean).join('\n') })) });
    const post = async (tries) => {
      const res = await fetch('/api/ask', { method: 'POST', signal: control.signal, headers: { 'Content-Type': 'application/json' }, body });
      const out = await res.json(); if (res.ok) return out;
      if (out.error !== 'busy' || !tries || !(out.wait <= 30)) throw new Error(out.error);
      put({ note: 'Busy, trying again in a few seconds' }); await new Promise((r) => { setTimeout(r, out.wait * 1000 + 300); }); control.signal.throwIfAborted();
      return post(tries - 1);
    };
    try {
      const a = await post(2);
      put({ a }); if (!['none', 'hospitals'].includes(a.view) && a.wards.length) focusWards({ wards: a.wards.map(idOf), layer: MEASURES[a.metric].layer });
    } catch (e) {
      if (control.signal.aborted && control.signal.reason !== 'timeout') return;
      const a = localAnswer(q, w, t); put(a ? { a } : { error: e.message === 'busy' ? 'busy' : 'offline' }); if (a && a.wards.length) focusWards({ wards: a.wards.map(idOf), layer: 'hri' });
    } finally { clearTimeout(timer); }
  }, []);

  const send = useCallback((raw) => {
    const q = raw.trim(); const now = live.current; if (!q || now.busy) return;
    const id = ++seq.current; focusWards(null); setText(''); setTurns([...now.turns, { id, q, ward: now.ward }]); setAt(id); run(id, q, now.ward, now.turns);
  }, [run]);
  const retry = (t) => { setTurns((all) => all.map((x) => (x.id === t.id ? { id: t.id, q: t.q, ward: t.ward } : x))); run(t.id, t.q, t.ward, turns.filter((x) => x.id < t.id)); };
  const reset = () => { if (abort.current) abort.current.abort(); setTurns([]); setAt(-1); focusWards(null); if (input.current) input.current.focus(); };
  const close = () => { setOpen(false); focusWards(null); };

  useEffect(() => {
    const show = () => { const p = takeAsk(); if (!p) return; setOpen(true); if (p.question) send(p.question); };
    show(); window.addEventListener('cue-open-ask', show); return () => window.removeEventListener('cue-open-ask', show);
  }, [send]);
  useEffect(() => () => { if (abort.current) abort.current.abort(); }, []);
  useEffect(() => {
    const pick = (e) => setWard((e.detail && e.detail.wardId) || null); const drop = () => setWard(null);
    window.addEventListener('aheadly-ward-selected', pick); window.addEventListener('aheadly-ward-deselected', drop);
    return () => { window.removeEventListener('aheadly-ward-selected', pick); window.removeEventListener('aheadly-ward-deselected', drop); };
  }, []);
  // After a dialog closes it hands focus back, so wait a moment before taking it.
  useEffect(() => { const t = setTimeout(() => { if (open && input.current) input.current.focus(); else if (wasOpen.current && opener.current) opener.current.focus(); wasOpen.current = open; }, 60); return () => clearTimeout(t); }, [open]);
  useLayoutEffect(() => { const el = input.current; if (el) { el.style.height = '40px'; el.style.height = `${Math.min(120, el.scrollHeight)}px`; } }, [text, open]);
  const shown = turns.find((t) => t.id === at); const ready = !!(shown && (shown.a || shown.error));
  useEffect(() => { const s = scroll.current; const c = current.current; if (s && c) s.scrollTo({ top: Math.max(0, c.offsetTop - s.offsetTop - 40), behavior: 'smooth' }); }, [at, ready]);

  // The ward's own panel sits under this one on the map, so step aside for it.
  const openWard = (id) => { close(); nav(MAP, { state: { ward: id, t: Date.now() } }); };
  const show = (wards, layer) => { nav(MAP, { state: { focus: wards, layer: layer || 'hri', t: Date.now() } }); if (window.matchMedia('(max-width: 1024px)').matches) setOpen(false); };
  const ideas = ward ? [`Why is ${wardNo(ward)} at risk?`, `What should we do first in ${wardNo(ward)}?`, 'How does it compare with Ward 03?'].filter((x) => ward !== 'Sector-03' || !/compare/.test(x)) : ['Which wards need attention first?', 'Where is dengue rising?', 'Draft a message to the drainage team'];

  return (
    <MotionConfig reducedMotion="user">
      <Place $map={onMap} $open={open}>
        <Shell $open={open} aria-label="Ask CUE" onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); close(); } }}>
          {!open ? <Opener ref={opener} type="button" onClick={() => setOpen(true)}><Mark aria-hidden="true" />Ask CUE<span aria-hidden="true"><FiArrowUp size={18} /></span></Opener> : (
            <>
              <Grow>
                <Top><h2><Mark aria-hidden="true" />Ask CUE</h2>{turns.length > 0 && <button type="button" className="new" onClick={reset}>New chat</button>}<IconButton type="button" onClick={close} aria-label="Close Ask CUE"><FiX size={19} /></IconButton></Top>
                <Scroll ref={scroll}>
                  {!turns.length && <Ideas><h3>What do you want to know?</h3><Next>{ideas.map((x) => <button key={x} type="button" onClick={() => send(x)}>{x}</button>)}</Next></Ideas>}
                  <div aria-live="polite">{turns.map((t) => (t.id === at
                    ? <Turn key={`${t.id}${t.a || t.error ? 'a' : 'w'}`} ref={current} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}><Answer turn={t} tables={tables} onMapPage={onMap} onWard={openWard} onShow={show} onAsk={send} onRetry={() => retry(t)} /></Turn>
                    : <Old key={t.id} type="button" title={t.q} aria-label={`Show the answer to: ${t.q}`} onClick={() => setAt(t.id)}>{t.q}</Old>))}</div>
                </Scroll>
              </Grow>
              <Line onSubmit={(e) => { e.preventDefault(); send(text); }} style={{ borderTop: `1px solid ${T.line}` }}>
                {ward && wardById[ward] && <Chip>{wardNo(ward)}<button type="button" aria-label={`Stop asking about ${wardNo(ward)}`} onClick={() => { setWard(null); input.current.focus(); }}><FiX size={14} /></button></Chip>}
                <textarea ref={input} rows={1} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }} placeholder={turns.length ? 'Ask a follow-up' : 'Ask anything'} aria-label="Your question" />
                <button type="submit" className="go" disabled={!text.trim() || busy} aria-label="Send"><FiArrowUp size={19} /></button>
              </Line>
              <Fine>Ask CUE is an AI and can make mistakes. Always double-check.</Fine>
            </>
          )}
        </Shell>
      </Place>
    </MotionConfig>
  );
}
