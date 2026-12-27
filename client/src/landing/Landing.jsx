import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowDown, FiArrowRight, FiArrowUpRight } from 'react-icons/fi';
import { TbBuildingBank, TbNews, TbRadio, TbSchool, TbTrophyFilled } from 'react-icons/tb';
import { LogoWithTagline } from '../cue/Logo';
import { C } from '../cue/tokens';
import { useReduced } from '../cue/motion';
import { loadGeo } from '../cue/map/wardModel';
import { PATHS, REPLAY_DAYS, THRESHOLD, at } from '../cue/replay';
import CityStage from './CityStage';
import { createSkyline } from './skyline';
import { enterPortal } from './PortalGate';
import { N, clamp, inside, mix, ramp, rgb, smooth, span, track } from './cityEngine';
import { BANDS, BY_ID, PART_MAX, RANKED, SIGNALS, STAR, WARDS, bandOf } from './data';
import { Flow, Fork, LagChart } from './charts';
import { jumpTo, scroller, useScrub } from './scrub';
import { Face, Page } from './styles';

const DARK = rgb(N.dark); const GROUND = rgb(N.ground); const WHITE = [255, 255, 255]; const INK = rgb(N.night);
const TEAL = rgb('#3FA893'); const RED = rgb('#E46A5E');
const HEAT = ['#4A2A1E', '#B4532A', '#F0A35C', '#FFE3B8'].map(rgb); const GREEN = ['#22352F', '#4F7A62', '#B5D6A7'].map(rgb); const STRESS = ['#24384B', '#7E5A45', '#E8894A', '#FFC58A'].map(rgb);
const bandRgb = Object.fromEntries(BANDS.map((b) => [b.key, rgb(b.color)]));
const riskOf = (s) => bandRgb[bandOf(s).key];
const unit = (v, a, b) => clamp((v - a) / (b - a));
const lstRange = [Math.min(...WARDS.map((w) => w.lst)), Math.max(...WARDS.map((w) => w.lst))]; const ndviRange = [Math.min(...WARDS.map((w) => w.ndvi)), Math.max(...WARDS.map((w) => w.ndvi))];
const heatRgb = (w) => ramp(HEAT, unit(w.lst, ...lstRange)); const greenRgb = (w) => ramp(GREEN, unit(w.ndvi, ...ndviRange));
const onColor = (c) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] > 125 ? INK : WHITE);
const TALL = 0.0044; // map units per HRI point
const bg = (stops) => `linear-gradient(90deg, ${stops.map((s) => `rgb(${s.map(Math.round).join(',')})`).join(',')})`;

// Where the city sits: right of the copy on desktop, above it on small screens.
const place = (w, h, size = 1) => (w > 900 ? { cx: w * 0.71, cy: h * 0.54, s: Math.min(w * 0.25, h * 0.41) * size } : { cx: w * 0.5, cy: h * 0.28, s: Math.min(w * 0.43, h * 0.21) * size });
const Say = ({ on, className = '', children }) => <div className={`say ${className} ${on ? 'on' : ''}`} aria-hidden={!on}>{children}</div>;

/* 1. The problem, and the first half of the insight */
const OPEN = [0, 0.15, 0.42, 0.63];
const BACKED = [
  [TbSchool, 'NIT Surathkal', 'Invested in CUE'],
  [TbBuildingBank, 'Mayor and Municipal Commissioner', 'Acknowledged CUE in Solapur'],
  [TbNews, 'Solapur’s leading newspaper', 'Featured CUE in print'],
  [TbRadio, 'All India Radio', 'Put CUE on air'],
];
function Opening({ geo, reduced, next }) {
  const { ref, prog, step } = useScrub(OPEN, { reduced, rests: [0, 0.38, 0.6, 0.98] });
  const people = useRef(null); const unseen = useRef(null); const seen = useRef(null);
  const sky = useRef(null); const skyCv = useRef(null); const glowCv = useRef(null); const tip = useRef(null); const born = useRef(0);
  const mouse = useRef({ x: 0, y: 0, on: 0, k: 0, px: 0, py: 0 });
  useEffect(() => () => { if (sky.current) sky.current.destroy(); sky.current = null; }, []);
  const onMove = (e) => { if (e.pointerType === 'touch' || reduced) return; const r = e.currentTarget.getBoundingClientRect(); Object.assign(mouse.current, { x: e.clientX - r.left, y: e.clientY - r.top, on: 1 }); };
  const onLeave = () => { mouse.current.on = 0; };
  const frame = useCallback(({ p, t, dt, w, h, city }) => {
    if (sky.current === null && skyCv.current) sky.current = createSkyline(skyCv.current, glowCv.current, city, { star: STAR, score: (id) => BY_ID[id].hri, color: (id) => riskOf(BY_ID[id].hri), onLost: () => { sky.current = false; skyCv.current.style.visibility = glowCv.current.style.visibility = 'hidden'; } }) || false;
    const live = sky.current; if (!born.current && t) born.current = t; const m = mouse.current; const ease = 1 - Math.exp(-dt / 220);
    m.k += (m.on - m.k) * ease; m.px += ((m.on ? m.x / w - 0.5 : 0) - m.px) * ease; m.py += ((m.on ? m.y / h - 0.5 : 0) - m.py) * ease;
    if (!people.current) people.current = city.scatter(STAR, 90, 0.5);
    const wide = w > 900; const hero = 1 - span(p, 0.12, 0.27); const flat = place(w, h, 1); const big = wide ? { cx: w * 0.695, cy: h * 0.62, s: Math.min(w * 0.335, h * 0.6) } : { cx: w * 0.5, cy: h * 0.395, s: Math.min(w * 0.4, h * 0.158) }; const scanA = span(p, 0.6, 0.68); const x = -1.25 + 2.5 * clamp((p - 0.66) / 0.22);
    const spread = clamp((p - 0.23) / 0.33) * 90; const known = clamp((p - 0.36) / 0.2) ** 1.7 * 84; const gone = 1 - span(p, 0.6, 0.66); let a = 0; let b = 0;
    const dots = p > 0.2 && gone > 0 ? people.current.map((q, i) => { const on = smooth(spread - i); const s = smooth(known - i); if (on > 0.5) { if (s > 0.5) b += 1; else a += 1; } return { x: q.x, y: q.y, a: on * gone, seen: s }; }) : null;
    if (unseen.current && dots) { unseen.current.textContent = a; seen.current.textContent = b; }
    const lit = (q) => smooth((x - city.byId[q.id].mid[0]) / 0.3 + 0.5) * scanA;
    const cam = { cx: flat.cx + (big.cx - flat.cx) * hero, cy: flat.cy + (big.cy - flat.cy) * hero, s: flat.s + (big.s - flat.s) * hero, rot: hero * (-32 + Math.sin(t / 11000) * 9 + m.px * 16), tilt: hero * (60 - m.py * 9) };
    if (live) {
      // Where the cursor touches the city, part-way up the blocks.
      const R = (cam.rot * Math.PI) / 180; const T = (cam.tilt * Math.PI) / 180; const u = (m.x - cam.cx) / cam.s; const v = ((m.y - cam.cy) / cam.s + 0.08 * Math.sin(T)) / Math.cos(T);
      const at0 = [u * Math.cos(R) + v * Math.sin(R), -u * Math.sin(R) + v * Math.cos(R)]; const over = m.on && hero > 0.9 ? city.wards.find((q) => inside(at0[0], at0[1], q.ring)) : null;
      live.draw({ cam, w, h, t, boot: t ? (t - born.current) / 1000 : 9, hero, point: [at0[0], at0[1], m.k * hero] });
      const el = tip.current; if (el) { el.style.opacity = over ? 1 : 0; if (over) { const q = BY_ID[over.id]; el.textContent = `${q.no}${q.place ? `, ${q.place}` : ''}: HRI ${q.hri}`; el.style.transform = `translate(${Math.min(m.x + 18, w - 260)}px, ${m.y - 44}px)`; } }
    }
    return {
      ...cam, grid: 0.6 + 0.4 * hero,
      height: (q) => (live ? 0 : BY_ID[q.id].hri * TALL * hero),
      color: (q) => { const base = live ? mix(DARK, GROUND, hero) : mix(DARK, riskOf(BY_ID[q.id].hri), hero); return mix(base, heatRgb(BY_ID[q.id]), lit(q)); },
      people: dots, dot: wide ? 3.6 : 2.6, scan: { x, a: scanA * (x < 1.24 ? 0.9 : 0) },
      label: (q) => { const l = lit(q); if (l < 0.5) return null; return { t: BY_ID[q.id].lst.toFixed(1), a: (l - 0.5) * 2, col: onColor(heatRgb(BY_ID[q.id])) }; },
    };
  }, []);
  return (
    <section ref={ref} className="scene ink" data-nav="problem" style={{ height: '620vh' }}>
      <div className="pin" onPointerMove={onMove} onPointerLeave={onLeave}>
        <CityStage features={geo} prog={prog} frame={frame} reduced={reduced} label="Three-dimensional map of Solapur's 16 wards. Taller, redder wards have a higher illustrative Health Risk Index." />
        <canvas ref={glowCv} className="sky glow" aria-hidden="true" />
        <canvas ref={skyCv} className="sky" aria-hidden="true" />
        <Say on={step === 0} className="title"><h1>A city shows symptoms before its people do.</h1></Say>
        <Say on={step === 0} className="hero">
          <p className="lede">CUE reads environmental stress in every ward and turns it into one Health Risk Index, so a municipal corporation can act before an outbreak does.</p>
          <div className="acts"><Link className="btn" to="/digital-twin">Open the ward map <FiArrowRight aria-hidden="true" /></Link><button type="button" className="btn quiet down" onClick={next}>See how HRI works <FiArrowDown aria-hidden="true" /></button></div>
          <ul className="backed" aria-label="Recognition for CUE"><li className="award"><strong>2<i>×</i></strong><div><b>National Awards</b><span aria-hidden="true"><TbTrophyFilled /><TbTrophyFilled /></span></div></li>{BACKED.map(([Icon, who, did]) => <li key={who}><Icon aria-hidden="true" /><div><b>{who}</b><span>{did}</span></div></li>)}</ul>
        </Say>
        <div className="tip" ref={tip} aria-hidden="true" />
        {step === 0 && <span className="tag corner">Solapur, 16 wards<span data-fine>. Illustrative scores</span></span>}
        <Say on={step === 1}>
          <h2>Hospitals see an outbreak last.</h2>
          <p className="lede">People are infected, feel unwell, wait, and then visit a clinic. Any system that counts patients starts counting late.</p>
        </Say>
        <Say on={step === 2}>
          <h2>By then you are responding, not preventing.</h2>
          <p className="lede">Beds fill, fogging starts and field teams go out. All of it happens after the ward is already sick.</p>
        </Say>
        <div className="say on" style={{ visibility: step === 1 || step === 2 ? 'visible' : 'hidden', opacity: step === 1 || step === 2 ? 1 : 0, justifyContent: 'flex-end', paddingBottom: 'clamp(24px, 7vh, 72px)', pointerEvents: 'none' }} aria-hidden="true">
          <div className="tally"><b ref={unseen}>0</b><span><i />Infected, not yet seen</span><b ref={seen}>0</b><span><i className="seen" />Reported by a hospital</span></div>
          <p className="note" style={{ marginTop: 14 }}>Illustration of reporting delay, not case data</p>
        </div>
        <Say on={step === 3}>
          <h2>The ward itself showed signs first.</h2>
          <p className="lede">Heat, standing water and thin vegetation change before people fall ill. A satellite can already see it, ward by ward.</p>
          <div className="scale"><i style={{ background: bg(HEAT) }} /><div><span>{lstRange[0].toFixed(1)}°C</span><span>{lstRange[1].toFixed(1)}°C</span></div></div>
          <p className="note" style={{ marginTop: 12 }}>Satellite-measured land surface temperature, ward averages. Acquisition date not recorded.</p>
        </Say>
      </div>
    </section>
  );
}

/* 2. The insight */
function Insight({ reduced }) {
  const { ref, prog } = useScrub([0], { reduced, rests: [1] });
  return (
    <div data-nav="insight" data-lit="1">
      <section ref={ref} className="scene lag" style={{ height: reduced ? '100vh' : '260vh' }}>
        <div className="pin">
          <div className="head split"><h2>The weather moves months before dengue does.</h2><p className="lede soft">That gap is an early warning. Read the environment and the outbreak announces itself while there is still time to stop it.</p></div>
          <div className="chart"><LagChart prog={prog} reduced={reduced} /></div>
          <p className="note soft" style={{ position: 'absolute', left: 'var(--pad)', bottom: '3vh' }}>Schematic curves. The offset reflects the lag range published for Pune.</p>
        </div>
      </section>
      <section className="wrap" style={{ paddingTop: 48 }}>
        <div className="proof">
          <div><div className="fig">2 to 5 months</div><p>How far temperature, rain and humidity ran ahead of dengue deaths in Pune, Maharashtra, from 2004 to 2015.</p><a href="https://doi.org/10.1038/s41598-025-85437-w" target="_blank" rel="noopener noreferrer">Scientific Reports, 2025<span className="sr-only"> (opens in a new tab)</span></a></div>
          <div><div className="fig">16 weeks</div><p>The advance warning a model in Singapore gave using only temperature and rainfall, tested against real outbreaks.</p><a href="https://doi.org/10.1371/journal.pntd.0001908" target="_blank" rel="noopener noreferrer">PLOS Neglected Tropical Diseases, 2012<span className="sr-only"> (opens in a new tab)</span></a></div>
        </div>
        <p className="limit" data-fine>These studies cover other cities and use their own methods. They show the signal exists. CUE has not yet measured its own lead time in Solapur.</p>
      </section>
    </div>
  );
}

/* 3. The innovation */
const HRI_MARKS = [0, 0.12, 0.22, 0.32, 0.42, 0.52, 0.64, 0.84];
const star = BY_ID[STAR];
function Innovation({ geo, reduced }) {
  const { ref, prog, step } = useScrub(HRI_MARKS, { reduced, rests: [0, 0.195, 0.295, 0.395, 0.495, 0.628, 0.8, 1] });
  const num = useRef(null);
  const frame = useCallback(({ p, w, h }) => {
    const wide = w > 900; const at0 = place(w, h, 1); const lift = SIGNALS.map((_, i) => span(p, 0.1 + i * 0.1, 0.17 + i * 0.1)); const fold = span(p, 0.63, 0.73); const gap = 0.37 * (1 - fold);
    const rise = span(p, 0.7, 0.79); const all = span(p, 0.84, 0.94); if (num.current) num.current.textContent = Math.round(star.hri * rise);
    const open = Math.max(...lift) * (1 - fold); const cam = { rot: -34 + p * 26, tilt: track(p, [[0, 24], [0.13, 60], [0.24, 71], [0.64, 71], [0.8, 56], [1, 54]]), s: at0.s * (wide ? 0.94 - 0.08 * open + 0.12 * all : 1 - 0.22 * open), cx: at0.cx - (wide ? w * 0.03 * open : 0), cy: at0.cy + (wide ? h * 0.235 * open + h * 0.05 * rise : h * 0.12 * open + h * 0.03 * rise), grid: 1, star: STAR };
    if (fold < 1) {
      const active = clamp(Math.floor((p - 0.1) / 0.1), 0, 4); const settled = span(p, 0.6, 0.64);
      // Bottom plate first, so each new signal lands on top of the last.
      const plates = SIGNALS.map((_, i) => ({ z: i * gap * (i ? 1 : 0) + (1 - lift[i]) * 0.5 * (1 - fold), a: i ? lift[i] : 1, name: wide ? SIGNALS[i].short : '', on: lift[i] * (1 - fold) * (i === active || settled > 0.5 ? 1 : 0.55), color: (q) => { const v = BY_ID[q.id].parts[i] / PART_MAX; const c = mix(DARK, ramp(STRESS, v), lift[i] * (i === active || settled > 0 ? 1 : 0.42)); const base = q.id === STAR ? mix(c, ramp(STRESS, v), lift[i]) : c; return mix(base, DARK, fold); } }));
      return { ...cam, plates: plates.filter((_, i) => i === 0 || lift[i] > 0), core: { a: span(p, 0.16, 0.2) * (1 - fold), top: plates.reduce((m, q, i) => (lift[i] > 0.02 ? Math.max(m, q.z) : m), 0) + 0.12 * (1 - fold) } };
    }
    return {
      ...cam, height: (q) => 0.014 + (q.id === STAR ? rise : all) * BY_ID[q.id].hri * TALL * 1.15, hot: (q) => q.id === STAR,
      color: (q) => mix(DARK, riskOf(BY_ID[q.id].hri), q.id === STAR ? rise : all),
      label: (q) => { const s = BY_ID[q.id].hri; const a = q.id === STAR ? rise : all; return { t: q.id === STAR ? Math.round(s * rise) : s, a, col: onColor(riskOf(s)) }; },
    };
  }, []);
  return (
    <section ref={ref} className="scene ink" data-nav="hri" style={{ height: '900vh' }}>
      <div className="pin">
        <CityStage features={geo} prog={prog} frame={frame} reduced={reduced} label="The ward map separates into five signal layers, then collapses into one score per ward." />
        <Say on={step === 0}>
          <h2>Our innovation: the Health Risk Index.</h2>
          <p className="lede">HRI is one score from 0 to 100 for every ward. It is built from five signals that rarely look alarming on their own.</p>
        </Say>
        <Say on={step >= 1 && step <= 5}>
          <h2>Five layers of one city.</h2>
          <ul className="sig">{SIGNALS.map((s, i) => <li key={s.key} className={step === i + 1 ? 'now' : step > i + 1 ? 'done' : ''}><div className="r"><span>{s.name}</span><span>{star.parts[i]}</span></div><div className="d"><p>{s.text}</p></div></li>)}</ul>
          <p className="note" style={{ marginTop: 16 }}>Points for {star.no}, {star.place}.<span data-fine> Illustrative.</span></p>
        </Say>
        <Say on={step === 6}>
          <div className="sum"><div className="num" ref={num}>0</div><span>out of 100<br />{star.no}</span></div>
          <div className="bar" aria-hidden="true">{SIGNALS.map((s, i) => <div key={s.key} style={{ width: `${star.parts[i]}%` }}><i style={{ background: `rgb(${mix(rgb('#8A4B2A'), rgb('#F5B27C'), i / 4).map(Math.round).join(',')})` }} /><span><b>{star.parts[i]}</b>{s.short}</span></div>)}<div className="cut"><em>Action line, {THRESHOLD}</em></div></div>
          <p className="lede" style={{ marginTop: 96 }}>A hot ward is not an emergency. A ward that is hot, wet, blocked and already unwell is. Adding the signals makes that visible.</p>
        </Say>
        <Say on={step === 7}>
          <h2>Now every ward has a number.</h2>
          <ul className="bands">{[...BANDS].reverse().map((b) => { const n = WARDS.filter((w) => bandOf(w.hri) === b).length; return <li key={b.key}><i style={{ background: b.color }} /><b style={{ fontWeight: 600 }}>{b.word}</b><span>{b.range}</span><span>{n} {n === 1 ? 'ward' : 'wards'}</span></li>; })}</ul>
          <p className="note" data-fine style={{ marginTop: 16 }}>Illustrative scores. The bands and weights are proposed, not yet validated in the field.</p>
        </Say>
      </div>
    </section>
  );
}

/* 4. How CUE works */
const HOW = [
  ['Sense', 'Satellite passes, weather, hospital reports, ASHA surveys and complaints from residents are brought to the same ward boundaries.'],
  ['Score', 'Five signals are added into one HRI per ward. The arithmetic is open, so anyone can check it.'],
  ['Prioritise', `Wards at ${THRESHOLD} or above are flagged and ranked, with the signals that pushed them there.`],
  ['Act', 'The planner lists actions for the ward and projects the score after each. Field reports then feed the next score.'],
];
const How = ({ reduced }) => (
  <section className="wrap" data-nav="how" data-lit="1">
    <div className="split"><h2>From scattered signals to a team on the street.</h2><p className="lede soft">CUE does not replace the systems a corporation already runs. It reads them together.</p></div>
    <Flow reduced={reduced} />
    <ol className="steps">{HOW.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
  </section>
);

/* 5. Ward intelligence */
const MODES = {
  hri: { name: 'Health Risk Index', get: (w) => w.hri, fmt: (v) => v, color: (w) => riskOf(w.hri), h: (w) => w.hri / 100, note: 'Illustrative scores' },
  heat: { name: 'Surface heat', get: (w) => w.lst, fmt: (v) => `${v.toFixed(1)}°`, color: heatRgb, h: (w) => 0.18 + 0.7 * unit(w.lst, ...lstRange), note: `Satellite measurement, ${lstRange.map((v) => v.toFixed(1)).join(' to ')}°C. Heights exaggerate the difference` },
  green: { name: 'Vegetation', get: (w) => w.ndvi, fmt: (v) => v.toFixed(2), color: greenRgb, h: (w) => 0.18 + 0.7 * unit(w.ndvi, ...ndviRange), note: 'Satellite vegetation index (NDVI), 2023. Below 0.25 means sparse cover' },
};
function Explorer({ geo, reduced }) {
  const [mode, setMode] = useState('hri'); const [id, setId] = useState(STAR); const M = MODES[mode]; const w = BY_ID[id]; const band = bandOf(w.hri);
  const live = useRef({}); live.current = { mode: M, id }; const rot = useRef({ to: -28, now: -28 }); const cur = useRef({}); const hover = useRef(null); const tip = useRef(null); const poke = useRef(null);
  useEffect(() => { if (poke.current) poke.current(); }, [mode, id]);
  const frame = useCallback(({ dt, w: W, h: H }) => {
    const { mode: m, id: sel } = live.current; const k = 1 - Math.exp(-dt / 170); rot.current.now += (rot.current.to - rot.current.now) * k;
    WARDS.forEach((q) => { const c = cur.current[q.id] || (cur.current[q.id] = { h: 0, c: DARK, up: 0 }); c.h += (m.h(q) - c.h) * k; c.c = mix(c.c, m.color(q), k); c.up += ((q.id === sel ? 1 : q.id === hover.current ? 0.5 : 0) - c.up) * k; });
    return {
      cx: W * 0.5, cy: H * 0.62, s: Math.min(W * 0.45, H * 0.52), rot: rot.current.now, tilt: 54, grid: 1, hot: (q) => q.id === sel,
      height: (q) => cur.current[q.id].h * 0.6 + 0.02, color: (q) => mix(cur.current[q.id].c, GROUND, 0.34 * (1 - Math.min(1, cur.current[q.id].up * 1.4))),
      label: (q) => ({ t: m.fmt(m.get(BY_ID[q.id])), a: 1, col: onColor(mix(cur.current[q.id].c, GROUND, 0.34 * (1 - Math.min(1, cur.current[q.id].up * 1.4)))) }),
    };
  }, []);
  const onHover = useCallback((q, x, y) => { hover.current = q; const el = tip.current; if (!el) return; el.style.opacity = q ? 1 : 0; if (q) { const b = BY_ID[q]; el.textContent = `${b.no}${b.place ? `, ${b.place}` : ''}`; el.style.transform = `translate(${x + 14}px, ${y - 34}px)`; } }, []);
  const onTurn = useCallback((d) => { rot.current.to += d; }, []);
  const vals = WARDS.map(M.get); const lo = mode === 'hri' ? 0 : Math.min(...vals) - (Math.max(...vals) - Math.min(...vals)) * 0.35; const hi = mode === 'hri' ? 100 : Math.max(...vals);
  const order = useMemo(() => [...RANKED].sort((a, b) => MODES[mode].get(b) - MODES[mode].get(a)), [mode]);
  return (
    <section className="ink explore" data-nav="wards">
      <div className="split"><h2>Ask any ward why.</h2><p className="lede">Every score opens into the signals behind it. Pick a ward, then switch layers to see what the satellite sees.</p></div>
      <div className="exgrid">
        <div>
          <div className="modes" role="group" aria-label="Map layer">{Object.entries(MODES).map(([k, m]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}>{m.name}</button>)}</div>
          <div className="stagebox"><CityStage features={geo} frame={frame} reduced={reduced} poke={poke} onPick={setId} onHover={onHover} onTurn={onTurn} label={`Ward map showing ${M.name}. Use the ranked ward buttons below to select a ward.`} /><div className="tip" ref={tip} aria-hidden="true" /><p className="note hint"><span data-fine={/illustrative/i.test(M.note) ? '' : undefined}>{M.note}. </span>Drag to turn the city.</p></div>
        </div>
        <div className="ward" aria-live="polite">
          <h3>{w.no}{w.place && <span className="soft" style={{ fontWeight: 400 }}>, {w.place}</span>}</h3>
          <div className="big"><b>{w.hri}</b><span><i aria-hidden="true" style={{ display: 'inline-block', width: 12, height: 12, background: band.color, marginRight: 8 }} />{band.word} risk</span></div>
          <dl>{SIGNALS.map((s, i) => <div key={s.key}><dt>{s.name}</dt><dd>{w.parts[i]}</dd><i aria-hidden="true" style={{ '--v': w.parts[i] / PART_MAX, '--c': band.color }} /></div>)}</dl>
          <div className="sat"><div><b>{w.lst.toFixed(1)}°C</b><span>Surface temperature, satellite</span></div><div><b>{w.ndvi.toFixed(2)}</b><span>Vegetation index, 2023</span></div></div>
        </div>
      </div>
      <h3 style={{ marginTop: 44 }}>Wards ranked by {M.name === MODES.hri.name ? M.name : M.name.toLowerCase()}</h3>
      <div className="rank" role="group" aria-label={`Wards ranked by ${M.name}`}>{order.map((q) => <button key={q.id} type="button" aria-pressed={q.id === id} aria-label={`${q.no}, ${M.name} ${M.fmt(M.get(q))}`} onClick={() => setId(q.id)}><span>{M.fmt(M.get(q))}</span><i style={{ height: `${unit(M.get(q), lo, hi) * 118}px`, background: `rgb(${M.color(q).map(Math.round).join(',')})` }} /><em>{q.n}</em></button>)}</div>
    </section>
  );
}

/* 6. Predictive intervention */
const DAYS = [
  [0, 'Heat builds in Ward 12', 'Surface temperature climbs and vegetation is thin. No one is ill.'],
  [3, 'Water stands in the drains', 'A second signal rises. HRI moves with it, still below the action line.'],
  [5, 'Residents report it', 'Complaints about garbage and blocked drains confirm what the satellite saw.'],
  [6, `HRI crosses ${THRESHOLD}`, 'The signals converge and the ward is flagged. Hospitals have reported nothing unusual.'],
  [7, 'Teams go out', 'Drain clearing, fogging, ASHA visits and local alerts start in one ward, not sixteen.'],
  [12.5, 'Two futures for one ward', 'With action the score falls to 43. Without it, the same ward reaches 90.'],
];
const D0 = 0.1; const D1 = 0.9; const dayAt = (p) => clamp((p - D0) / (D1 - D0)) * REPLAY_DAYS;
function Intervention({ geo, reduced }) {
  const marks = useMemo(() => [0, ...DAYS.map(([d]) => Math.max(0.07, D0 + (d / REPLAY_DAYS) * (D1 - D0) - 0.012))], []);
  const { ref, prog, step } = useScrub(marks, { reduced, rests: [0, ...DAYS.map(([d], i) => (i === DAYS.length - 1 ? 1 : D0 + (d / REPLAY_DAYS) * (D1 - D0)))] });
  const day = useRef(null); const fork = useRef(null);
  const frame = useCallback(({ p, t, w, h, city }) => {
    const wide = w > 900; const b = place(w, h, 1); const d = dayAt(p); const v = at(PATHS.act, d); const v2 = at(PATHS.wait, d); const split = clamp((d - 7) / 1.2); const near = span(p, 0.02, 0.12);
    if (day.current) day.current.textContent = `Day ${Math.floor(d + 0.25)}`; if (fork.current) fork.current.set(d);
    const col = d > 7 ? ramp([riskOf(73), rgb('#EBDCC0'), TEAL], split) : riskOf(v); const q0 = city.byId[STAR]; const K = TALL * 1.35;
    return {
      cx: b.cx, cy: b.cy + h * (wide ? 0.12 : 0.04), s: b.s * (1 + near * (wide ? 0.3 : 0.02)), fx: q0.mid[0] * near * 0.7, fy: q0.mid[1] * near * 0.7, rot: -30 + p * 44, tilt: 58, grid: 1,
      height: (q) => 0.014 + (q.id === STAR ? near * v * K : 0), hot: (q) => q.id === STAR && near > 0.5, color: (q) => (q.id === STAR ? mix(DARK, col, near) : DARK),
      ring: { id: STAR, z: 0.014 + THRESHOLD * K, r: 0.5, a: near * 0.85, col: WHITE, label: `Action line, ${THRESHOLD}`, lx: -Math.cos((30 - p * 44) * (Math.PI / 180)), ly: -Math.sin((30 - p * 44) * (Math.PI / 180)) },
      ghost: { id: STAR, z: 0.014 + v2 * K, a: split, col: RED },
      label: (q) => (q.id === STAR ? { t: Math.round(v), a: near, col: onColor(col) } : null),
    };
  }, []);
  return (
    <section ref={ref} className="scene ink" data-nav="act" style={{ height: '720vh' }}>
      <div className="pin">
        <CityStage features={geo} prog={prog} frame={frame} reduced={reduced} label="Ward 12 rises as its HRI climbs past 65, then sinks after teams are sent. A dashed outline shows the score if nobody acts." />
        <Say on={step === 0}><h2>See it coming, then change it.</h2><p className="lede">Follow one ward for fourteen days. Same ward, same signals, and one decision on day seven.</p></Say>
        <Say on={step > 0}>
          <div className="day" ref={day}>Day 0</div>
          <div className="ev">{DAYS.map(([d, t, x], i) => <div key={d} className={step === i + 1 ? 'on' : ''} aria-hidden={step !== i + 1}><h3>{t}</h3><p>{x}</p></div>)}</div>
          <Fork ref={fork} />
          <p className="note" style={{ marginTop: 12 }}>Scenario written to show how CUE works. Not a measured result.</p>
        </Say>
      </div>
    </section>
  );
}

/* 7. Governance */
const SHIFT = [
  ['When does action start?', 'After hospitals confirm cases', `When a ward crosses ${THRESHOLD}`],
  ['Where do teams go first?', 'Where patients have been counted', 'Where risk is highest'],
  ['Can the decision be explained?', 'From separate registers and calls', 'From five signals behind one score'],
  ['Did it work?', 'Case counts, weeks later', 'The same ward, scored before and after'],
];
const PILOT = [
  ['Past case records, by ward', 'To test whether HRI would have flagged earlier outbreaks, and to set its weights from evidence.'],
  ['Agreed data feeds', 'Hospital reports, ASHA surveys and sanitation complaints, shared on a fixed schedule.'],
  ['One monsoon season', 'Run HRI beside current surveillance and publish how early it was, and how often it was wrong.'],
];
const DOORS = [
  ['/smc', 'City', 'Ward map, action planner, forecast and policy brief for municipal health officers.'],
  ['/hospital', 'Hospital', 'Report cases, track beds and stock, hand over shifts.'],
  ['/community', 'Community', 'Report sanitation problems, check symptoms, track vaccines.'],
  ['/asha-welcome', 'ASHA field', 'Household surveys and escalation for field workers.'],
];
const Governance = () => (
  <div data-nav="impact" data-lit="1">
    <section className="wrap">
      <div className="split"><h2>A corporation that acts on risk, not on counts.</h2><p className="lede soft">The larger change is in how decisions are made, and how they are defended afterwards.</p></div>
      <table className="shift"><thead><tr><th scope="col">The question</th><th scope="col">Counting cases</th><th scope="col">With HRI</th></tr></thead><tbody>{SHIFT.map(([q, a, b]) => <tr key={q}><th scope="row">{q}</th><td data-l="Counting cases">{a}</td><td data-l="With HRI">{b}</td></tr>)}</tbody></table>
    </section>
    <section className="wrap pilot"><div className="split"><div><h2>What a pilot needs.</h2><p className="lede soft"><span data-fine>CUE is a working prototype with illustrative scores. </span>Three things would turn it into evidence.</p><div className="acts"><Link className="btn" to="/scientific-validation">Read the scientific basis <FiArrowRight aria-hidden="true" /></Link></div></div><ul>{PILOT.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ul></div></section>
  </div>
);
const Close = () => (
  <section className="ink" id="portals" data-nav="portals">
    <div className="wrap" style={{ paddingBottom: 56 }}><h2 style={{ maxWidth: '16ch' }}>Four ways into the same picture.</h2></div>
    <div className="doors">{DOORS.map(([to, t, d]) => <Link key={to} to={to} onClick={(e) => enterPortal(e, to)}><b>{t}</b><span className="soft">{d}</span><FiArrowUpRight size={26} aria-hidden="true" /></Link>)}</div>
    <footer><LogoWithTagline height={40} color="#fff" size={14} /><nav aria-label="Footer"><Link to="/dashboard">How it works</Link><Link to="/data-sources">Data sources</Link><Link to="/scientific-validation">Scientific basis</Link><Link to="/problem-statement">Problem statement</Link></nav><p className="note" data-fine>CUE by ARVA is a prototype. Scores and scenarios are illustrative. Surface temperature and vegetation are satellite measurements. It is not connected to live city data and is not in use by any city.</p></footer>
  </section>
);

const NAV = [['problem', 'Problem'], ['insight', 'Insight'], ['hri', 'HRI'], ['how', 'How it works'], ['wards', 'Wards'], ['act', 'Intervention'], ['impact', 'Governance']];
export default function Landing() {
  const [geo, setGeo] = useState(null); const [here, setHere] = useState({ id: 'problem', lit: false }); const reduced = useReduced(); const root = useRef(null);
  useEffect(() => { let on = true; loadGeo().then((g) => on && setGeo(g.features)).catch(() => {}); return () => { on = false; }; }, []);
  // The app shell may put bars above the scroll area, so pinned scenes follow its height, not the window's.
  useEffect(() => { const sc = scroller(); if (!sc) return undefined; const ro = new ResizeObserver(() => root.current && root.current.style.setProperty('--vh', `${sc.clientHeight}px`)); ro.observe(sc); return () => ro.disconnect(); }, []);
  useEffect(() => {
    const sc = scroller(); if (!sc) return undefined;
    const read = () => { const y0 = sc.getBoundingClientRect().top; let cur = null; root.current.querySelectorAll('[data-nav]').forEach((el) => { if (el.getBoundingClientRect().top - y0 <= 40) cur = el; }); const id = cur ? cur.dataset.nav : 'problem'; const lit = !!(cur && cur.dataset.lit); setHere((h) => (h.id === id && h.lit === lit ? h : { id, lit })); };
    sc.addEventListener('scroll', read, { passive: true }); read(); return () => sc.removeEventListener('scroll', read);
  }, []);
  // Long pages of pinned scenes: a jump cuts rather than racing through every scene on the way.
  const go = useCallback((id, p = 0) => jumpTo(root.current.querySelector(`[data-nav="${id}"]`), p, false), []);
  return (
    <Page ref={root}>
      <Face />
      <header className={`top ${here.lit ? 'lit' : ''}`}>
        <Link to="/" aria-label="CUE by ARVA, home" onClick={() => go('problem')}><LogoWithTagline height={22} /></Link>
        <nav aria-label="Sections">{NAV.map(([id, t]) => <button key={id} type="button" aria-current={here.id === id ? 'true' : undefined} onClick={() => go(id)}>{t}</button>)}</nav>
        <button type="button" className="btn" onClick={() => go('portals')}>Choose a portal</button>
      </header>
      <Opening geo={geo} reduced={reduced} next={() => go('hri')} />
      <Insight reduced={reduced} />
      <Innovation geo={geo} reduced={reduced} />
      <How reduced={reduced} />
      <Explorer geo={geo} reduced={reduced} />
      <Intervention geo={geo} reduced={reduced} />
      <Governance />
      <Close />
    </Page>
  );
}
