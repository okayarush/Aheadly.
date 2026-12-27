import styled, { createGlobalStyle } from 'styled-components';
import { C } from '../cue/tokens';
import { N } from './cityEngine';

export const Face = createGlobalStyle`
  @font-face { font-family: 'Archivo'; src: url('/fonts/archivo-latin-var.woff2') format('woff2'); font-weight: 100 900; font-stretch: 62% 125%; font-display: swap; }
`;
const out = 'cubic-bezier(.16,1,.3,1)';

export const Page = styled.div`
  --night: ${N.night}; --rule: rgba(147,166,184,.26); --mute: #A6B6C5; --pad: clamp(20px, 4.4vw, 72px); --award: clamp(236px, 20vw, 390px); --gold: #F6BC3F;
  font-family: 'Archivo', 'Inter', -apple-system, sans-serif; font-size: 17px; font-weight: 400; line-height: 1.5; color: ${C.ink}; background: #fff; font-variant-numeric: tabular-nums;
  && h1, && h2 { font-family: inherit; font-weight: 560; font-stretch: 112%; letter-spacing: -.032em; line-height: 1.02; margin: 0; text-wrap: balance; }
  && h1 { font-size: clamp(40px, 5.9vw, 96px); } && h2 { font-size: clamp(34px, 4.3vw, 72px); }
  && h3 { font-family: inherit; font-weight: 600; font-size: 20px; letter-spacing: -.015em; line-height: 1.2; margin: 0; }
  p { margin: 0; text-wrap: pretty; } a { color: inherit; }
  ::selection { background: ${C.action}; color: #fff; }
  && :focus-visible { outline: 2px solid currentColor; outline-offset: 4px; box-shadow: none; }
  .lede { font-size: clamp(17px, 1.35vw, 21px); line-height: 1.5; max-width: 40ch; margin-top: 24px; }
  .ink { background: var(--night); color: #fff; } .ink .lede, .ink .soft { color: var(--mute); } .soft { color: ${C.grey}; }
  .note { font-size: 14px; line-height: 1.45; } .ink .note { color: var(--mute); }
  .tag { display: inline-block; font-size: 13px; line-height: 1; padding: 6px 9px; border: 1px dashed currentColor; opacity: .85; }

  && .btn { display: inline-flex; align-items: center; justify-content: center; gap: 12px; min-height: 50px; padding: 0 24px; border: 0; border-radius: 0; font: 600 16px/1.2 'Archivo', sans-serif; text-decoration: none; cursor: pointer; background: ${C.action}; color: #fff; transition: background 200ms, color 200ms; }
  && .btn:hover { background: ${C.ink}; } .btn svg { transition: transform 320ms ${out}; } .btn:hover svg { transform: translateX(4px); } .btn.down:hover svg { transform: translateY(4px); }
  && .ink .btn { background: #fff; color: ${N.night}; } && .ink .btn:hover { background: #D5E0EA; }
  && .ink .btn.quiet { background: transparent; color: #fff; box-shadow: inset 0 0 0 1px rgba(255,255,255,.38); } && .ink .btn.quiet:hover { box-shadow: inset 0 0 0 1px #fff; background: transparent; }
  .acts { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 34px; }

  /* header */
  .top { position: sticky; top: 0; z-index: 20; height: 64px; margin-bottom: -64px; padding: 0 var(--pad); display: flex; align-items: center; gap: 32px; transition: background 360ms, color 360ms; background: var(--night); color: #fff; }
  .top.lit { background: #fff; color: ${C.ink}; } .top > a { display: block; }
  .top nav { margin: 0 auto; display: flex; gap: clamp(14px, 1.9vw, 30px); } .top nav button { position: relative; background: none; border: 0; padding: 0; height: 64px; font: 500 14px/1 'Archivo', sans-serif; color: inherit; opacity: .62; cursor: pointer; transition: opacity 200ms; }
  .top nav button:hover, .top nav button[aria-current] { opacity: 1; } .top nav button::after { content: ''; position: absolute; left: 0; right: 0; bottom: 14px; height: 2px; background: currentColor; transform: scaleX(0); transform-origin: left; transition: transform 420ms ${out}; } .top nav button[aria-current]::after { transform: scaleX(1); }
  && .top .btn { min-height: 38px; padding: 0 16px; font-size: 14px; } && .top:not(.lit) .btn { background: #fff; color: ${N.night}; }
  @media (max-width: 1020px) { .top nav { display: none; } .top { justify-content: space-between; } }

  /* pinned scenes */
  .scene { position: relative; } .pin { position: sticky; top: 0; height: var(--vh, 100dvh); overflow: hidden; }
  .city { position: absolute; inset: 0; } .city canvas { display: block; }
  .say { position: absolute; left: var(--pad); top: 64px; bottom: 0; width: min(37vw, 640px); display: flex; flex-direction: column; justify-content: center; align-items: flex-start; visibility: hidden; opacity: 0; filter: blur(8px); transform: translateY(18px); pointer-events: none; transition: opacity 240ms, filter 240ms, transform 240ms, visibility 0s 240ms; }
  .say.on { visibility: visible; opacity: 1; filter: none; transform: none; pointer-events: auto; transition: opacity 620ms 140ms, filter 620ms 140ms, transform 900ms 140ms ${out}, visibility 0s; }
  /* opening: the living skyline, its glow behind it, copy in front */
  .sky { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; } .sky.glow { filter: blur(26px) saturate(1.3); opacity: .75; }
  .say.title { right: var(--pad); width: auto; justify-content: flex-start; padding-top: clamp(20px, 4.4vh, 48px); } && .say.title h1 { font-size: min(6.1vw, 12vh, 130px); line-height: .95; letter-spacing: -.04em; font-weight: 600; max-width: 8.6em; }
  .say.hero { right: var(--pad); width: auto; justify-content: flex-end; } .say.hero .lede { max-width: 34ch; color: #C6D2DD; }
  .backed { list-style: none; margin: clamp(22px, 4vh, 40px) calc(-1 * var(--pad)) 0; padding: 0 0 0 var(--pad); align-self: stretch; display: grid; grid-template-columns: 1fr 1.36fr 1.2fr 1fr var(--award); background: #fff; color: ${N.night}; animation: slab 900ms 1100ms ${out} backwards; }
  .backed li { display: flex; align-items: center; gap: 14px; min-height: 124px; padding: 16px 12px 16px 20px; border-left: 1px solid ${C.line}; animation: land 700ms ${out} backwards; } .backed li:nth-child(2) { border-left: 0; padding-left: 0; }
  .backed li:nth-child(2) { animation-delay: 1500ms; } .backed li:nth-child(3) { animation-delay: 1620ms; } .backed li:nth-child(4) { animation-delay: 1740ms; } .backed li:nth-child(5) { animation-delay: 1860ms; }
  .backed svg { flex: none; width: clamp(30px, 2.7vw, 48px); height: auto; stroke-width: 1.5; color: ${C.action}; }
  .backed b { display: block; font-size: clamp(18px, 1.45vw, 28px); font-weight: 680; font-stretch: 110%; letter-spacing: -.025em; line-height: 1.08; text-wrap: balance; } .backed span { display: block; margin-top: 7px; font-size: clamp(15px, 1.1vw, 18px); font-weight: 600; line-height: 1.25; color: ${C.action}; }
  /* the awards: one gold tower standing out of the band */
  .backed li.award { order: 9; position: relative; overflow: hidden; align-self: end; flex-direction: column; align-items: flex-start; justify-content: space-between; gap: 14px; height: clamp(216px, 31vh, 340px); margin-top: -100vh; padding: clamp(16px, 1.5vw, 26px) clamp(20px, 1.7vw, 32px); border: 0; background: var(--gold); color: ${N.night}; animation: tower 1200ms 2150ms ${out} backwards; }
  .award strong { font-size: clamp(116px, 11.2vw, 210px); font-weight: 720; font-stretch: 112%; letter-spacing: -.05em; line-height: .76; padding-top: .04em; } .award strong i { font-style: normal; font-size: .72em; margin-left: .04em; }
  .award > div { width: 100%; display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; } .backed .award b { font-size: clamp(25px, 2.2vw, 42px); font-weight: 720; line-height: 1; } .backed .award span { display: flex; gap: 2px; margin: 0; } .backed .award svg { width: clamp(26px, 2.1vw, 38px); color: ${N.night}; }
  .award::after { content: ''; position: absolute; inset: -20% auto -20% 0; width: 45%; background: linear-gradient(90deg, transparent, rgba(255,255,255,.75), transparent); transform: translateX(-160%) skewX(-18deg); animation: sheen 6s 3s ease-in-out infinite; pointer-events: none; }
  @keyframes tower { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0); } } @keyframes sheen { 0% { transform: translateX(-160%) skewX(-18deg); } 24%, 100% { transform: translateX(330%) skewX(-18deg); } }
  @media (max-width: 1240px) and (min-width: 901px) { .backed li:not(.award) svg { display: none; } }
  @keyframes slab { from { transform: translateY(100%); } } @keyframes land { from { opacity: 0; transform: translateY(16px); } }
  .say.low { justify-content: flex-end; padding-bottom: clamp(40px, 9vh, 96px); }
  .corner { position: absolute; right: calc(var(--award) + 24px); background: var(--night); bottom: 148px; }

  .tally { display: grid; grid-template-columns: auto auto; gap: 6px 18px; margin-top: 32px; font-size: 16px; } .tally b { font-weight: 500; font-size: 40px; line-height: 1; letter-spacing: -.03em; min-width: 2ch; } .tally span { align-self: end; padding-bottom: 3px; color: var(--mute); }
  .tally i { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 9px; box-shadow: inset 0 0 0 1.4px #B9C7D4; } .tally i.seen { background: #D9483B; box-shadow: none; }
  .scale { margin-top: 30px; width: min(100%, 340px); font-size: 14px; } .scale i { display: block; height: 10px; } .scale div { display: flex; justify-content: space-between; margin-top: 8px; color: var(--mute); }

  /* signals */
  .sig { list-style: none; margin: 30px 0 0; padding: 0; width: min(100%, 500px); } .sig li { border-top: 1px solid var(--rule); padding: 13px 0; opacity: .5; transition: opacity 400ms; } .sig li.done { opacity: .82; } .sig li.now { opacity: 1; }
  .sig .r { display: flex; justify-content: space-between; align-items: baseline; font-weight: 500; font-size: 19px; } .sig .r span:last-child { font-size: 22px; opacity: 0; transition: opacity 400ms; } .sig li.done .r span:last-child, .sig li.now .r span:last-child { opacity: 1; }
  .sig .d { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 520ms ${out}; } .sig .d p { overflow: hidden; font-size: 16px; line-height: 1.45; color: var(--mute); max-width: 42ch; } .sig li.now .d { grid-template-rows: 1fr; } .sig li.now .d p { padding-top: 6px; }
  .sum { display: flex; align-items: flex-end; gap: 18px; } .num { font-size: clamp(110px, 15vw, 248px); font-weight: 480; font-stretch: 104%; letter-spacing: -.055em; line-height: .78; } .sum span { font-size: 17px; line-height: 1.35; color: var(--mute); }
  .bar { position: relative; display: flex; width: min(100%, 560px); margin-top: 44px; background: rgba(147,166,184,.16); } .bar > div { position: relative; border-right: 2px solid var(--night); } .bar i { display: block; height: 26px; transform-origin: left; } .bar span { position: absolute; top: 34px; left: 0; font-size: 13px; line-height: 1.25; color: var(--mute); white-space: nowrap; } .bar b { display: block; font-weight: 600; font-size: 16px; color: #fff; }
  .bar .cut { position: absolute; left: 65%; top: -10px; height: 46px; border-right: 0; border-left: 1.5px dashed #fff; } .bar .cut em { position: absolute; bottom: 100%; left: -1px; padding-bottom: 5px; white-space: nowrap; font-style: normal; font-size: 13px; color: #fff; }
  .bands { list-style: none; margin: 32px 0 0; padding: 0; width: min(100%, 440px); } .bands li { display: grid; grid-template-columns: 14px 1fr 1fr auto; gap: 14px; align-items: center; padding: 12px 0; border-top: 1px solid var(--rule); font-size: 16px; } .bands i { width: 14px; height: 14px; } .bands span { color: var(--mute); }

  /* light sections */
  .wrap { padding: clamp(96px, 13vh, 160px) var(--pad); } .split { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 24px 64px; align-items: end; }
  .chart { position: absolute; left: var(--pad); right: var(--pad); } .chart svg { display: block; width: 100%; height: 100%; overflow: visible; } .chart text { font-family: 'Archivo', sans-serif; }
  .lag h2 { max-width: 15ch; } .lag .head { position: absolute; left: var(--pad); right: var(--pad); top: clamp(92px, 13vh, 132px); } .lag .chart { top: 34vh; bottom: 9vh; }
  .proof { display: grid; grid-template-columns: 1fr 1fr; gap: 40px 64px; } .proof .fig { font-size: clamp(44px, 5.4vw, 88px); font-weight: 520; font-stretch: 108%; letter-spacing: -.04em; line-height: 1; } .proof p { margin-top: 16px; max-width: 46ch; } .proof a, .src { display: inline-block; margin-top: 12px; font-size: 15px; text-underline-offset: 4px; color: ${C.action}; }
  .limit { margin-top: 56px; padding-top: 20px; border-top: 1px solid ${C.line}; max-width: 74ch; font-size: 16px; color: ${C.grey}; }
  .flow { position: relative; height: clamp(300px, 44vh, 460px); margin: 56px 0 40px; } .flow canvas { position: absolute; inset: 0; }
  .steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 32px; list-style: none; margin: 0; padding: 0; } .steps li { border-top: 2px solid ${C.ink}; padding-top: 16px; } .steps p { margin-top: 10px; font-size: 16px; color: ${C.grey}; }

  /* ward explorer */
  .explore { padding: clamp(96px, 13vh, 150px) var(--pad) 72px; } .exgrid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 380px); gap: 24px 56px; margin-top: 44px; }
  .stagebox { position: relative; height: min(64vh, 640px); min-height: 400px; } .modes { display: flex; flex-wrap: wrap; } && .modes button { background: none; border: 0; border-radius: 0; color: var(--mute); font: 500 15px/1 'Archivo', sans-serif; min-height: 44px; padding: 0 16px; box-shadow: inset 0 0 0 1px var(--rule); margin-right: -1px; cursor: pointer; transition: background 200ms, color 200ms; } && .modes button:hover { color: #fff; } && .modes button[aria-pressed='true'] { background: #fff; color: ${N.night}; }
  .hint { position: absolute; left: 0; bottom: 0; } .tip { position: absolute; left: 0; top: 0; pointer-events: none; background: #fff; color: ${N.night}; font-size: 14px; font-weight: 600; line-height: 1; padding: 8px 10px; white-space: nowrap; opacity: 0; transition: opacity 120ms; }
  .ward .big { display: flex; align-items: baseline; gap: 14px; margin: 22px 0 6px; } .ward .big b { font-size: 92px; font-weight: 500; letter-spacing: -.05em; line-height: .85; } .ward .big span { font-size: 17px; }
  .ward dl { margin: 26px 0 0; } .ward dl div { display: grid; grid-template-columns: 1fr auto; gap: 7px 12px; padding: 9px 0; font-size: 16px; } .ward dd { margin: 0; } .ward dl i { grid-column: 1 / -1; height: 4px; background: rgba(147,166,184,.2); } .ward dl i::before { content: ''; display: block; height: 100%; width: 100%; background: var(--c); transform: scaleX(var(--v)); transform-origin: left; transition: transform 700ms ${out}, background 400ms; }
  .sat { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--rule); } .sat b { display: block; font-size: 26px; font-weight: 500; letter-spacing: -.02em; } .sat span { font-size: 14px; color: var(--mute); }
  .rank { display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); gap: 5px; height: 178px; margin-top: 12px; } && .rank button { position: relative; background: none; border: 0; border-radius: 0; padding: 0 0 26px; height: 178px; display: flex; flex-direction: column; justify-content: flex-end; cursor: pointer; color: #fff; font: 500 14px/1 'Archivo', sans-serif; } .rank i { display: block; margin-top: 7px; opacity: .72; transition: height 700ms ${out}, opacity 200ms, background 400ms; } .rank button:hover i, .rank button[aria-pressed='true'] i { opacity: 1; } .rank em { position: absolute; bottom: 0; left: 0; right: 0; font-style: normal; font-size: 13px; color: var(--mute); line-height: 20px; } .rank button[aria-pressed='true'] em { background: #fff; color: ${N.night}; font-weight: 600; }

  /* intervention */
  .day { font-size: clamp(84px, 10.5vw, 176px); font-weight: 480; letter-spacing: -.055em; line-height: .84; font-stretch: 104%; } .ev { position: relative; width: 100%; height: 168px; margin-top: 26px; } .ev > div { position: absolute; inset: 0; opacity: 0; filter: blur(6px); transition: opacity 260ms, filter 260ms; } .ev > div.on { opacity: 1; filter: none; transition: opacity 520ms 120ms, filter 520ms 120ms; } && .ev h3 { font-size: clamp(24px, 2.1vw, 34px); font-weight: 560; letter-spacing: -.025em; } .ev p { margin-top: 10px; color: var(--mute); max-width: 40ch; }
  .fork { width: min(100%, 520px); height: 210px; } .fork svg { width: 100%; height: 100%; overflow: visible; display: block; } .fork text { font-family: 'Archivo', sans-serif; font-size: 13px; }

  /* governance */
  .shift { width: 100%; border-collapse: collapse; margin-top: 64px; text-align: left; } .shift th, .shift td { padding: 26px 32px 26px 0; border-top: 1px solid ${C.line}; vertical-align: top; } .shift thead th { border-top: 0; padding: 0 32px 14px 0; font-size: 15px; font-weight: 500; color: ${C.grey}; } .shift tbody th { width: 30%; font-weight: 500; font-size: 17px; } .shift td { width: 35%; font-size: clamp(19px, 1.7vw, 26px); line-height: 1.22; letter-spacing: -.015em; } .shift td:nth-child(2) { color: ${C.grey}; } .shift td:nth-child(3) { font-weight: 600; }
  .shift tbody tr:last-child > * { border-bottom: 1px solid ${C.line}; }
  .pilot { background: ${C.cream2}; } .pilot ul { list-style: none; margin: 0; padding: 0; } .pilot li { padding: 20px 0; border-top: 1px solid ${C.line}; } .pilot li p { margin-top: 6px; color: ${C.grey}; }
  .pilot .split { align-items: start; }
  .doors a { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 6fr) 32px; gap: 8px 40px; align-items: center; padding: 26px var(--pad); border-top: 1px solid var(--rule); text-decoration: none; transition: background 260ms; } .doors b { font-size: clamp(26px, 2.8vw, 44px); font-weight: 540; font-stretch: 110%; letter-spacing: -.03em; line-height: 1.05; } .doors svg { transition: transform 360ms ${out}; } .doors a:hover { background: #13263A; } .doors a:hover svg { transform: translate(4px, -4px); } && .doors a:focus-visible { outline-offset: -4px; }
  footer { padding: 56px var(--pad) 32px; display: grid; gap: 28px; border-top: 1px solid var(--rule); } footer nav { display: flex; flex-wrap: wrap; gap: 6px 28px; font-size: 15px; } footer nav a { padding: 8px 0; text-underline-offset: 4px; } footer p { max-width: 78ch; }

  @media (max-width: 900px) {
    font-size: 16px;
    .say, .say.hero, .say.low { left: 0; right: 0; width: auto; top: 50%; bottom: 0; padding: 0 20px 28px; justify-content: flex-start; } .say.hero { top: auto; justify-content: flex-end; padding-bottom: 0; }
    .say.title { top: 64px; bottom: auto; padding: 18px 20px 0; } && .say.title h1 { font-size: clamp(36px, 11vw, 72px); line-height: 1; max-width: none; } .say.hero .acts { flex-wrap: nowrap; width: 100%; } && .say.hero .btn { flex: 1; padding: 0 6px; font-size: 14px; white-space: nowrap; } .say.hero .btn svg { display: none; }
    .backed { grid-template-columns: 1fr 1fr; margin: 18px -20px 0; padding: 0; } .backed li, .backed li:nth-child(2) { min-height: 0; padding: 11px 12px 11px 20px; gap: 10px; } .backed li:nth-child(even) { border-left: 0; } .backed li:nth-child(n + 4) { border-top: 1px solid ${C.line}; } .backed li:not(.award) svg { display: none; } .backed b { font-size: 17px; } .backed span { font-size: 14px; margin-top: 3px; } .say.hero .lede { font-size: 16px; line-height: 1.4; }
    .backed li.award { order: 0; grid-column: 1 / -1; flex-direction: row; align-items: center; justify-content: flex-start; height: 76px; margin: 0; padding: 0 20px; gap: 16px; } .award strong { font-size: 68px; } .award > div { align-items: center; } .backed .award b { font-size: 23px; } .backed .award svg { width: 28px; } .lede { margin-top: 14px; } .acts { margin-top: 20px; }
    .tally { margin-top: 18px; } .tally b { font-size: 30px; } .scale { margin-top: 18px; } .corner { display: none; }
    .sig { margin-top: 14px; } .sig li { padding: 7px 0; } .sig .r { font-size: 16px; } .sig .r span:last-child { font-size: 17px; } .sig .d p { font-size: 15px; } .num { font-size: 104px; } .bar { margin-top: 44px; } .bar span { font-size: 11px; } .bar b { font-size: 14px; } .bands { margin-top: 16px; } .bands li { padding: 8px 0; }
    .split, .proof, .exgrid { grid-template-columns: minmax(0, 1fr); } .steps { grid-template-columns: 1fr 1fr; } .lag .chart { top: 40vh; bottom: 12vh; }
    .stagebox { height: 420px; } .rank { gap: 3px; } .rank button { font-size: 12px; } .rank em { font-size: 11px; }
    .day { font-size: 76px; } .ev { height: 128px; margin-top: 14px; } .ev p { margin-top: 6px; } .fork { height: 141px; } .fork text { font-size: 18px; } && .modes button { padding: 0 11px; font-size: 14px; }
    .shift, .shift tbody, .shift tr, .shift th, .shift td { display: block; width: auto; } .shift thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); } .shift tbody th { padding: 20px 0 8px; width: auto; } .shift td { border: 0; padding: 0 0 10px; width: auto; } .shift td::before { content: attr(data-l); display: block; font-size: 14px; font-weight: 400; letter-spacing: 0; color: ${C.grey}; } .shift tbody tr:last-child > * { border-bottom: 0; }
    .doors a { grid-template-columns: 1fr 28px; } .doors span { grid-column: 1; } .doors svg { grid-row: 1; grid-column: 2; }
  }
  @media (max-width: 520px) { .steps { grid-template-columns: 1fr; } .acts .btn { width: 100%; } }
  @media (max-height: 700px) and (min-width: 901px) { .say.hero .lede { max-width: 42ch; } .backed li { min-height: 100px; } .num { font-size: 130px; } .sig li { padding: 8px 0; } .ev { height: 130px; } .fork { height: 150px; } .day { font-size: 96px; } }
  @media (prefers-reduced-motion: reduce) { .backed, .backed li, .backed li.award { animation: none; } .award::after { display: none; } .say, .say.on, .ev > div, .ev > div.on { transition: none; transform: none; filter: none; } }
`;
