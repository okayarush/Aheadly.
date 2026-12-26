// Themeable tokens. Each falls back to the standard value, so a component using T looks the
// same everywhere except inside the glass shell (html[data-shell="glass"]), which sets the variables.
import { css } from 'styled-components';
import { C, FONT } from './tokens';

const v = (name, fallback) => `var(--t-${name}, ${fallback})`;
export const T = {
  ink: v('ink', C.ink), grey: v('grey', C.grey), line: v('line', C.line), surface: v('surface', '#FFFFFF'), fill: v('fill', C.cream2),
  action: v('action', C.action), actionSoft: v('action-soft', C.actionSoft), btn: v('btn', C.action), btnHover: v('btn-hover', C.actionDark),
  good: v('good', C.tealDeep), bad: v('bad', C.redDeep), warn: v('warn', '#FDF6E3'), warnLine: v('warn-line', C.amber),
  strong: v('strong', C.ink), edge: v('edge', '#8A98A6'), font: v('font', FONT),
};

// Light values. Also used for anything that must look like paper in both appearances.
export const paperVars = css`
    --t-good: #1C6455; --t-bad: #A3271D; --t-warn: #FFF4D9; --t-warn-line: #EBCF90; --t-contour: rgba(40,60,90,.06); --t-field: #868B96; --t-grid-of: visible;
    --t-lift: 0 0 0 .5px rgba(20,25,40,.09), 0 1px 2px rgba(20,25,40,.04), 0 10px 28px rgba(20,25,40,.055); --t-lift-up: 0 0 0 .5px rgba(20,25,40,.12), 0 3px 8px rgba(20,25,40,.07), 0 20px 44px rgba(20,25,40,.12);
    --t-font: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, 'Noto Sans Devanagari', sans-serif;
    --t-ink: #1D1D1F; --t-grey: #55585F; --t-line: rgba(0,0,0,.09); --t-surface: #FFFFFF; --t-fill: rgba(110,115,130,.1);
    --t-action: #0A59B8; --t-action-soft: rgba(10,98,204,.11); --t-btn: #0B62CC; --t-btn-hover: #0953AE; --t-strong: #1D1D1F; --t-edge: rgba(0,0,0,.14);
    --t-glass: rgba(250,250,252,.8); --t-panel: rgba(250,250,252,.88); --t-rim: rgba(255,255,255,.75); --t-map: #EEF0F2; --t-water: #4C97DB; --t-leaf: #3F9A5C; --t-severe: #B4372F;
    --t-shadow: 0 0 0 .5px rgba(0,0,0,.1), 0 2px 6px rgba(20,25,40,.06), 0 14px 40px rgba(20,25,40,.16);
    --t-thumb: #FFFFFF; --t-thumb-shadow: 0 0 0 .5px rgba(0,0,0,.05), 0 1px 3px rgba(0,0,0,.16);
    --t-r: 10px; --t-tag-r: 6px; --t-R: 20px; --t-ai-inset: 38px 12px 12px auto; --t-ai-w: 400px; --t-item-inset: 8px; --t-item-r: 10px; --t-search: 20px; --t-press: .97; --t-scrim: rgba(20,22,30,.32); --t-focus: #2F86EA;
    --t-sheet-anim: cueSheetIn 380ms cubic-bezier(.2,.9,.25,1) both; --t-scrim-anim: fadeIn 200ms ease-out both; --t-sheet-shadow: 0 0 0 .5px rgba(0,0,0,.14), 0 30px 90px rgba(10,15,30,.35);
    --t-grid-gap: 8px; --t-grid-bg: transparent; --t-grid-border: 0; --t-tile: rgba(110,115,130,.1); --t-tile-r: 14px;
    --t-bar: #F6F6F8; --t-bar-line: rgba(0,0,0,.09); color-scheme: light;
`;
export const glassVars = css`
  html[data-shell="glass"] { ${paperVars} }
  html[data-shell="glass"][data-theme="dark"] {
    --t-good: #74D3B8; --t-bad: #FF9A90; --t-warn: #3B321F; --t-warn-line: #6E5D31; --t-contour: rgba(190,210,240,.055); --t-field: #82868F;
    --t-lift: 0 0 0 .5px rgba(255,255,255,.09), 0 10px 28px rgba(0,0,0,.28); --t-lift-up: 0 0 0 .5px rgba(255,255,255,.18), 0 20px 44px rgba(0,0,0,.45);
    --t-ink: #F5F5F7; --t-grey: #B3B6BE; --t-line: rgba(255,255,255,.12); --t-surface: #1E1F24; --t-fill: rgba(255,255,255,.09);
    --t-action: #7DBBFF; --t-action-soft: rgba(90,165,255,.18); --t-btn: #1667CF; --t-btn-hover: #1F74E0; --t-strong: #3A3C44; --t-edge: rgba(255,255,255,.2);
    --t-glass: rgba(32,33,39,.8); --t-panel: rgba(28,29,34,.88); --t-rim: rgba(255,255,255,.12); --t-map: #14151A; --t-water: #5AA9F0; --t-leaf: #5CBF7B; --t-severe: #FF8A80;
    --t-shadow: 0 0 0 .5px rgba(0,0,0,.6), 0 14px 44px rgba(0,0,0,.5);
    --t-thumb: #5A5D68; --t-thumb-shadow: 0 1px 3px rgba(0,0,0,.4); --t-scrim: rgba(0,0,0,.55); --t-tile: rgba(255,255,255,.08);
    --t-sheet-shadow: 0 0 0 .5px rgba(255,255,255,.16), 0 30px 90px rgba(0,0,0,.6); --t-bar: #1A1B1F; --t-bar-line: rgba(255,255,255,.12); color-scheme: dark;
  }
  .cue-fade { animation: fadeIn 320ms ease-out; }
  @keyframes cueSheetIn { from { opacity: 0; transform: translateY(14px) scale(.965); } }
  html[data-shell="glass"] ::selection { background: var(--t-action-soft); color: var(--t-ink); }
  html[data-shell="glass"] input, html[data-shell="glass"] select, html[data-shell="glass"] textarea { color: var(--t-ink); background-color: var(--t-surface); }
  html[data-shell="glass"] select { appearance: none; -webkit-appearance: none; padding-right: 38px !important; text-overflow: ellipsis; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23848992' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 6l3-3 3 3M5 10l3 3 3-3'/%3E%3C/svg%3E") !important; background-repeat: no-repeat !important; background-position: right 12px center !important; background-size: 16px !important; }
  html[data-shell="glass"] body { font-family: var(--t-font); color: var(--t-ink); background: var(--t-map); }
  html[data-shell="glass"] :focus-visible { outline-color: var(--t-focus); }
  html[data-shell="glass"] main:focus-visible, html[data-shell="glass"] [tabindex="-1"]:focus-visible { outline: none; }
  html[data-shell="glass"] .leaflet-container { background: var(--t-map); font-family: var(--t-font); }
  html[data-shell="glass"] .cue-tip { background: rgba(29,29,31,.92); border-radius: 9px; padding: 6px 11px; font-weight: 500; }
  html[data-shell="glass"] .leaflet-popup-content-wrapper { background: var(--t-surface) !important; color: var(--t-ink) !important; border-radius: 16px !important; box-shadow: var(--t-shadow) !important; }
  html[data-shell="glass"] .leaflet-popup-tip { background: var(--t-surface) !important; }
  html[data-shell="glass"] .leaflet-container a.leaflet-popup-close-button { color: var(--t-ink) !important; }
  html[data-shell="glass"] .leaflet-container .leaflet-control-attribution { background: var(--t-glass); color: var(--t-grey); border-radius: 6px; padding: 1px 7px; a { color: var(--t-grey); } }
  @media (max-width: 1024px) { html[data-shell="glass"] { --t-ai-inset: 0 0 0 auto; } }
  @keyframes cueGrow { from { transform: scaleY(0); } }
  @keyframes cueRise { from { opacity: 0; transform: translateY(14px); } }
  /* Paper is always light. */
  @media print { html[data-shell="glass"], html[data-shell="glass"][data-theme="dark"] { ${paperVars} --t-map: #fff; --t-lift: 0 0 0 1px #D3DAE2; } }
  @media (prefers-reduced-transparency: reduce) { html[data-shell="glass"] { --t-glass: var(--t-surface); --t-panel: var(--t-surface); } }
  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) { html[data-shell="glass"] { --t-glass: var(--t-surface); --t-panel: var(--t-surface); } }
`;

// Frosted surface for anything that floats over the map.
export const glass = css`background: var(--t-glass); -webkit-backdrop-filter: blur(30px) saturate(180%); backdrop-filter: blur(30px) saturate(180%); box-shadow: inset 0 .5px 0 var(--t-rim), var(--t-shadow); color: var(--t-ink);`;
