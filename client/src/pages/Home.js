import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { FiArrowDown, FiArrowRight, FiArrowUpRight } from 'react-icons/fi';
import { C, RISK } from '../cue/tokens';
import Logo, { MadeByArva } from '../cue/Logo';
import { Button, IllustrativeTag, Micro, NumberTicker, RiskBadge } from '../cue/ui';
import { Section, Lead, Rise } from '../cue/Page';
import { useReduced } from '../cue/motion';
import { PROBLEMS, STREAMS } from '../cue/content';
import StaticField from '../cue/map/StaticField';
import { HOSPITALS, hriValues, loadGeo, signalSources } from '../cue/map/wardModel';

const STAR = 'Sector-12'; // The ward the story follows. Same scores as the map and the planner.
const NOW = 73; const AFTER = 43;
const DARK = { color: '#352F29', level: 'LOW', label: '', word: '' };

// Camera and copy for each scroll step. `k` drifts to `k2` while the step is on screen.
const STEPS = [
  { id: 'city', title: 'A health risk score for every city ward.', k: 1, k2: 1.04 },
  { id: 'quiet', title: 'Hospitals see an outbreak last.', k: 1, k2: 1.05, dx: 0.03 },
  { id: 'signals', title: 'The signs come earlier, in pieces.', ward: STAR, k: 1.45, k2: 1.55, dx: 0.06 },
  { id: 'score', title: 'CUE adds them up.', ward: STAR, k: 1.62, k2: 1.72, dx: 0.09 },
  { id: 'act', title: 'Then you send a team.', ward: STAR, k: 1.66, k2: 1.5, dx: 0.09 },
  { id: 'all', title: 'Now do it for all 16.', k: 1, k2: 1 },
];

const PAD = (w, h) => (w > 900 ? { l: w * 0.5, r: 76, t: 96, b: 56 } : { l: 20, r: 20, t: 76, b: h * (w > 600 ? 0.42 : 0.5) });

const Bar = styled.header`
  position: absolute; z-index: 5; top: 0; left: 0; right: 0; height: 72px; padding: 0 28px; display: flex; align-items: center; gap: 28px; color: ${C.cream};
  nav { margin-left: auto; display: flex; align-items: center; gap: 24px; } nav > a:not(.go) { color: ${C.cream}; font-size: 14px; font-weight: 700; text-decoration: none; padding: 12px 0; box-shadow: inset 0 0 0 ${C.orange}; transition: box-shadow 180ms; }
  nav > a:not(.go):hover { box-shadow: inset 0 -3px 0 ${C.orange}; }
  @media (max-width: 640px) { padding: 0 16px; height: 64px; nav > a:not(.go) { display: none; } }
`;
const Story = styled.div`position: relative; background: ${C.ink}; height: ${STEPS.length * 100 + 40}vh;`;
const Stage = styled.div`position: sticky; top: 0; height: 100vh; height: 100dvh; overflow: hidden; background: ${C.ink}; color: ${C.cream};`;
const MapPane = styled.div`position: absolute; inset: 0;`;

const Caption = styled.div`
  position: absolute; left: 28px; top: 72px; bottom: 40px; width: min(48%, 760px); display: flex; flex-direction: column; justify-content: center; align-items: flex-start; pointer-events: none;
  visibility: ${(p) => (p.$on ? 'visible' : 'hidden')}; transition: visibility 0s ${(p) => (p.$on ? '0s' : '260ms')};
  h1, h2 { font-size: clamp(40px, 6.3vw, 112px); font-weight: 900; letter-spacing: -0.06em; line-height: .93; margin: 0; }
  .rest { opacity: ${(p) => (p.$on ? 1 : 0)}; transform: translateY(${(p) => (p.$on ? 0 : '14px')}); transition: opacity ${(p) => (p.$on ? '420ms 260ms' : '160ms')}, transform 600ms ${(p) => (p.$on ? '260ms' : '0ms')} cubic-bezier(.16,1,.3,1); margin-top: 24px; width: 100%; }
  .rest p { font-size: clamp(16px, 1.35vw, 20px); line-height: 1.5; max-width: 34ch; color: #D9D1C7; }
  a, button { pointer-events: auto; }
  @media (max-width: 900px) { left: 0; right: 0; width: auto; top: 50%; bottom: 0; padding: 20px 16px 30px; background: ${C.ink}; border-top: 1px solid ${C.inkLine}; justify-content: flex-start; .rest { margin-top: 14px; } .rest p { max-width: 46ch; } h1, h2 { font-size: clamp(36px, 10vw, 64px); } }
  @media (min-width: 601px) and (max-width: 900px) { top: 58%; padding: 28px 28px 40px; }
  @media (prefers-reduced-motion: reduce) { &, .rest { transition: none; transform: none; } }
`;
const Word = styled.span`
  display: inline-block; overflow: hidden; vertical-align: top; padding: .06em .05em .14em 0; margin: -.06em 0 -.14em;
  i { font-style: normal; display: inline-block; transform: translateY(${(p) => (p.$on ? '0' : '115%')}); transition: transform ${(p) => (p.$on ? '720ms' : '180ms')} cubic-bezier(.16,1,.3,1); transition-delay: ${(p) => (p.$on ? p.$i * 45 : 0)}ms; }
  @media (prefers-reduced-motion: reduce) { i { transition: none; } }
`;
const Big = styled.div`
  display: flex; align-items: flex-end; gap: 20px; margin-top: 4px; .n { font-size: clamp(110px, 17vw, 290px); font-weight: 900; letter-spacing: -0.08em; line-height: .76; font-variant-numeric: tabular-nums; margin-left: -.04em; padding-right: .06em; } .m { padding-bottom: 2px; display: grid; gap: 10px; justify-items: start; }
  @media (max-width: 900px) { .n { font-size: clamp(88px, 25vw, 170px); } }
`;
const Pieces = styled.ul`list-style: none; padding: 0; margin: 0; display: grid; max-width: 460px; li { display: flex; align-items: center; gap: 14px; padding: 11px 0; border-top: 1px solid ${C.inkLine}; font-size: 17px; font-weight: 700; } li span { margin-left: auto; font-weight: 500; color: ${C.greyInk}; font-size: 15px; text-align: right; }
  @media (max-width: 900px) { li { font-size: 15px; padding: 8px 0; } li span { font-size: 14px; } }`;
const Ticks = styled.div`position: absolute; right: 12px; top: 50%; transform: translateY(-50%); display: grid; z-index: 4;
  button { width: 32px; height: 32px; background: none; border: 0; display: grid; place-items: center; cursor: pointer; } button::before { content: ''; width: 8px; height: 8px; background: ${C.greyInk}; transition: transform 240ms cubic-bezier(.16,1,.3,1), background 160ms; } button:hover::before { background: ${C.cream}; } button[aria-current="step"]::before { background: ${C.orange}; transform: scale(1.75); }
  @media (max-width: 900px) { display: none; }`;
const Progress = styled.div`position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: ${C.ink3}; z-index: 4; i { display: block; height: 100%; background: ${C.orange}; transform-origin: left; transform: scaleX(0); }`;
const Row = styled.div`display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 24px; @media (max-width: 900px) { margin-top: 16px; }`;

const Huge = styled.h2`&& { font-size: clamp(40px, 7.4vw, 124px); font-weight: 900; letter-spacing: -0.06em; line-height: .92; margin: 0; max-width: 13ch; }`;

const Weights = styled.div`margin-top: 44px;
  .bar { display: flex; height: 132px; gap: 3px; } .bar i { display: block; transform-origin: bottom; } .bar.in i { animation: up 700ms cubic-bezier(.16,1,.3,1) both; } @keyframes up { from { transform: scaleY(0); } }
  dl { display: grid; grid-template-columns: repeat(6, 1fr); gap: 0 20px; margin: 24px 0 0; } dl > div { border-top: 2px solid ${C.ink}; padding-top: 12px; display: flex; flex-direction: column-reverse; justify-content: flex-end; } dt { font-size: 15px; font-weight: 700; } dd { margin: 0 0 4px; font-size: 38px; font-weight: 900; letter-spacing: -0.05em; line-height: 1; }
  @media (max-width: 1024px) { dl { grid-template-columns: repeat(3, 1fr); gap: 24px 16px; } } @media (max-width: 480px) { .bar { height: 88px; } dl { grid-template-columns: repeat(2, 1fr); } } @media (prefers-reduced-motion: reduce) { .bar.in i { animation: none; } }`;
const Problem = styled.article`display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px 56px; padding: 34px 0 38px; border-top: 2px solid ${C.ink}; h3 { font-size: clamp(26px, 3.4vw, 50px); font-weight: 900; letter-spacing: -0.05em; line-height: 1; margin: 0; max-width: 14ch; } p { font-size: 17px; line-height: 1.55; max-width: 52ch; } p.q { color: ${C.grey}; margin-top: 14px; } h4 { font-size: 15px; font-weight: 800; margin: 0 0 4px; } h4:not(:first-child) { margin-top: 18px; }
  @media (max-width: 800px) { grid-template-columns: 1fr; padding: 26px 0 30px; }`;
const Door = styled(Link)`
  position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 48px; gap: 8px 40px; align-items: center; padding: 30px 28px; color: ${C.cream}; text-decoration: none; border-top: 1px solid ${C.inkLine}; overflow: hidden; isolation: isolate; transition: color 160ms;
  &::before { content: ''; position: absolute; inset: 0; background: ${C.orange}; transform: scaleY(0); transform-origin: bottom; transition: transform 380ms cubic-bezier(.16,1,.3,1); z-index: -1; }
  b { font-size: clamp(32px, 5.4vw, 84px); font-weight: 900; letter-spacing: -0.06em; line-height: .95; } span { font-size: 17px; line-height: 1.45; color: #D9D1C7; transition: color 160ms; } svg { width: 40px; height: 40px; justify-self: end; transition: transform 320ms cubic-bezier(.16,1,.3,1); }
  &:hover, &:focus-visible { color: ${C.ink}; } &:hover span, &:focus-visible span { color: ${C.ink}; } &:hover::before, &:focus-visible::before { transform: scaleY(1); } &:hover svg { transform: translate(4px, -4px); } &:active b { transform: translateY(2px); }
  @media (max-width: 800px) { grid-template-columns: 1fr 32px; padding: 22px 16px; b { grid-column: 1; } span { grid-column: 1; font-size: 16px; } svg { grid-row: 1; grid-column: 2; width: 28px; height: 28px; } }`;
const Foot = styled.footer`background: ${C.cream}; padding: 64px 28px 32px; .tag { font-size: clamp(22px, 2.6vw, 36px); font-weight: 800; letter-spacing: -0.04em; line-height: 1.1; margin-top: 24px; } .base { display: flex; flex-wrap: wrap; gap: 14px 40px; justify-content: space-between; align-items: flex-end; margin-top: 56px; padding-top: 20px; border-top: 1px solid ${C.line}; } .base p { font-size: 14px; line-height: 1.5; color: ${C.grey}; max-width: 62ch; } .mark svg { width: min(100%, 720px); height: auto; } @media (max-width: 640px) { padding: 44px 16px 26px; }`;

const Title = ({ text, on, as: As = 'h2' }) => (
  <As aria-label={text}>{text.split(' ').map((w, i) => <React.Fragment key={i}>{i > 0 && ' '}<Word aria-hidden="true" $on={on} $i={i}><i>{w}</i></Word></React.Fragment>)}</As>
);

const DOORS = [
  ['/smc', 'City', 'Ward map, action planner, forecast and policy brief for municipal health officers.'],
  ['/hospital', 'Hospital', 'Report cases, track beds and stock, hand over shifts.'],
  ['/community', 'Community', 'Report sanitation problems, check symptoms, track vaccines.'],
  ['/asha-welcome', 'ASHA field', 'Household surveys and escalation for field workers.'],
];

export default function Home() {
  const [geo, setGeo] = useState(null);
  const [step, setStep] = useState(0);
  const [landed, setLanded] = useState(false);
  const [cooled, setCooled] = useState(false);
  const reduced = useReduced();
  const field = useRef(null); const story = useRef(null); const fill = useRef(null);
  const camera = useRef({ ward: null, k: 1 });

  useEffect(() => { loadGeo().then(setGeo).catch(() => {}); }, []);

  // Scroll drives the camera and the progress bar through refs. React only hears about step changes.
  useEffect(() => {
    const sc = document.getElementById('content'); let raf = 0;
    const read = () => {
      raf = 0; const el = story.current; if (!el) return;
      const span = el.offsetHeight - sc.clientHeight; const p = Math.max(0, Math.min(1, sc.scrollTop / span));
      const at = p * STEPS.length; const i = Math.min(STEPS.length - 1, Math.floor(at)); const s = STEPS[i];
      camera.current = { ward: s.ward || null, k: s.k + (s.k2 - s.k) * Math.min(1, at - i), dx: window.innerWidth > 900 ? s.dx || 0 : 0 };
      if (fill.current) fill.current.style.transform = `scaleX(${p})`;
      setStep(i); if (field.current) field.current.wake();
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    sc.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on); read();
    return () => { sc.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);

  const values = useMemo(() => {
    const id = STEPS[step].id;
    if (id === 'city') return hriValues();
    if (id === 'all') return hriValues({ [STAR]: { score: AFTER, level: 'ACTED' } });
    const rest = Object.fromEntries(Object.keys(hriValues()).map((w) => [w, DARK]));
    if (id === 'score' && landed) rest[STAR] = { color: RISK.HIGH.color, level: 'HIGH', label: NOW, word: RISK.HIGH.word };
    if (id === 'act') rest[STAR] = cooled ? { color: C.teal, level: 'ACTED', label: AFTER, word: 'Acted on', acted: true } : { color: RISK.HIGH.color, level: 'HIGH', label: NOW, word: RISK.HIGH.word };
    return rest;
  }, [step, landed, cooled]);

  // One signature move per step. Leaving a step clears whatever was still in the air.
  useEffect(() => {
    const f = field.current; const id = STEPS[step].id; setLanded(false); setCooled(false);
    if (!f) return undefined;
    f.fx = []; f.ambient = id === 'city' || id === 'all'; f.setMarkers(f.ambient ? [] : HOSPITALS); f.edge = f.ambient ? 0.75 : id === 'quiet' ? 0.5 : 0.14;
    let live = true; const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => live && fn(), reduced ? 0 : ms));
    if (id === 'signals' && !reduced) {
      const volley = () => { signalSources(STAR, f).forEach((s, i) => f.signal(s.type, s.from, STAR, { delay: i * 220, d: 1300 })); later(volley, 2400); };
      later(volley, 350);
    }
    if (id === 'score') later(() => f.converge(STAR, signalSources(STAR, f), () => { if (!live) return; setLanded(true); f.land(STAR, 'CRITICAL'); }), 300);
    if (id === 'act') later(() => f.dispatch('Sector-07', STAR, { count: 22, onArrive: () => { if (live) f.cool(STAR, C.teal, { onDone: () => live && setCooled(true) }); } }), 400);
    return () => { live = false; timers.forEach(clearTimeout); };
  }, [step, geo, reduced]);

  const go = (i) => { const sc = document.getElementById('content'); const span = story.current.offsetHeight - sc.clientHeight; sc.scrollTo({ top: (span * (i + 0.15)) / STEPS.length, behavior: reduced ? 'auto' : 'smooth' }); };
  const on = (id) => STEPS[step].id === id;

  const body = {
    city: (
      <>
        <p>See which ward needs help, why, and what to do first. Built for Solapur&apos;s 16 wards.</p>
        <Row>
          <Button as={Link} to="/digital-twin">Open the ward map <FiArrowRight aria-hidden="true" /></Button>
          <Button $v="lineInk" onClick={() => go(1)}>See how it works <FiArrowDown aria-hidden="true" /></Button>
        </Row>
        <Row><IllustrativeTag ink>Illustrative scores</IllustrativeTag></Row>
      </>
    ),
    quiet: <p>People fall ill, wait, then visit a clinic. When the cases are counted, the ward has been at risk for days.</p>,
    signals: (
      <Pieces>
        <li>Satellite<span>Heat and standing water</span></li>
        <li>ASHA workers<span>Fever at the doorstep</span></li>
        <li>Residents<span>Blocked drains, garbage</span></li>
        <li>Hospitals<span>First cases</span></li>
      </Pieces>
    ),
    score: (
      <>
        <Big><span className="n"><NumberTicker value={on('score') && landed ? NOW : 0} duration={700} /></span><span className="m"><RiskBadge level="HIGH" ink /><IllustrativeTag ink /></span></Big>
        <p style={{ marginTop: 24 }}>Ward 12 scores 73 out of 100. Anything from 65 up is flagged for action.</p>
      </>
    ),
    act: (
      <>
        <Big><span className="n" style={{ color: cooled ? C.teal : C.cream, transition: 'color 300ms' }}><NumberTicker value={on('act') && cooled ? AFTER : NOW} duration={900} /></span><span className="m"><IllustrativeTag ink>Projected, illustrative</IllustrativeTag></span></Big>
        <p style={{ marginTop: 24 }}>Fogging, drain clearing and ASHA visits. The planner shows what each action should do to the score before you commit.</p>
      </>
    ),
    all: (
      <>
        <p>Every morning starts with the five wards that need you most.</p>
        <Row><Button as={Link} to="/digital-twin" state={{ brief: true, t: 1 }}>Read the morning brief <FiArrowRight aria-hidden="true" /></Button><IllustrativeTag ink>Illustrative scores</IllustrativeTag></Row>
      </>
    ),
  };

  return (
    <div>
      <Story ref={story}>
        <Stage>
          <Bar>
            <Link to="/" aria-label="CUE home"><Logo height={26} color={C.cream} /></Link>
            <nav aria-label="Main">
              <Link to="/dashboard">How it works</Link>
              <Link to="/data-sources">Data sources</Link>
              <Button className="go" $v="lineInk" onClick={() => document.getElementById('roles').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })}>Choose a role</Button>
            </nav>
          </Bar>
          <MapPane><StaticField geo={geo} values={values} camera={camera} fieldRef={field} pad={PAD} label="Map of Solapur's 16 wards coloured by illustrative risk score" /></MapPane>
          {STEPS.map((s) => (
            <Caption key={s.id} $on={on(s.id)}>
              <Title text={s.title} on={on(s.id)} as={s.id === 'city' ? 'h1' : 'h2'} />
              <div className="rest">{body[s.id]}</div>
            </Caption>
          ))}
          <Ticks>{STEPS.map((s, i) => <button key={s.id} type="button" aria-label={`Go to: ${s.title}`} aria-current={step === i ? 'step' : undefined} onClick={() => go(i)} />)}</Ticks>
          <Progress aria-hidden="true"><i ref={fill} /></Progress>
        </Stage>
      </Story>

      <Section style={{ paddingTop: 96, paddingBottom: 96 }}>
        <Rise><Huge>Six sources. One number.</Huge><Lead style={{ fontSize: 19, marginTop: 22 }}>Each source has a fixed share of the score, so anyone can ask why a ward is red and get an answer.</Lead></Rise>
        <Weights>
          <Rise className="bar" aria-hidden="true">{STREAMS.map(({ n, w, c }, i) => <i key={n} style={{ flex: w, background: c, animationDelay: `${i * 70}ms` }} />)}</Rise>
          <dl>{STREAMS.map(({ n, w }) => <div key={n}><dt>{n}</dt><dd>{w}%</dd></div>)}</dl>
        </Weights>
        <Micro style={{ marginTop: 28 }}>Proposed weights, not yet validated in the field</Micro>
      </Section>

      <Section style={{ paddingTop: 88 }}>
        <Rise><Huge>Four problems we took on</Huge><Lead style={{ fontSize: 19, marginTop: 22, marginBottom: 48 }}>From the Smart India Hackathon 2026 problem statement for Solapur. Here is what the demo does today and what comes next.</Lead></Rise>
        {PROBLEMS.map((p) => (
          <Rise key={p.t}><Problem><div><h3>{p.t}</h3><p className="q">{p.q}</p></div><div><h4>In this demo</h4><p>{p.now}</p><h4>Planned</h4><p>{p.next}</p></div></Problem></Rise>
        ))}
      </Section>

      <section id="roles" style={{ background: C.ink, color: C.cream }} aria-labelledby="roles-h">
        <Rise style={{ padding: '88px clamp(16px, 3.4vw, 28px) 48px' }}><Huge id="roles-h">Who are you today?</Huge></Rise>
        {DOORS.map(([to, t, d]) => <Door key={to} to={to}><b>{t}</b><span>{d}</span><FiArrowUpRight aria-hidden="true" /></Door>)}
      </section>

      <Foot>
        <div className="mark"><Logo height={150} /></div>
        <p className="tag">A health risk score for every city ward.</p>
        <div className="base"><p>CUE is a prototype. Scores, cases and forecasts are illustrative. It is not connected to live city data and is not in use by any city.</p><MadeByArva /></div>
      </Foot>
    </div>
  );
}
