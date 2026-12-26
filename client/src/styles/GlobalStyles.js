import { createGlobalStyle } from 'styled-components';
import { C, FONT } from '../cue/tokens';
import { glassVars } from '../cue/theme';

const GlobalStyles = createGlobalStyle`
  *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
  html { font-size: 16px; -webkit-text-size-adjust: 100%; }
  body {
    font-family: ${FONT}; font-weight: 400; line-height: 1.5; color: ${C.ink}; background: ${C.cream};
    -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; overflow-x: hidden;
  }
  h1, h2, h3, h4, h5, h6 { font-weight: 600; line-height: 1.35; }
  h1 { font-size: 24px; } h2 { font-size: 18px; } h3 { font-size: 16px; } h4 { font-size: 15px; }
  p { text-wrap: pretty; }
  a { color: inherit; }
  img { max-width: 100%; }
  button { font-family: inherit; cursor: pointer; border: 0; border-radius: 0; padding: 0.75rem 1.25rem; font-weight: 600; }
  button:disabled { cursor: not-allowed; }
  input, select, textarea { font-family: inherit; font-size: 1rem; border: 1px solid #8A98A6; border-radius: 4px; padding: 0.75rem; background: #fff; color: ${C.ink}; }

  :focus { outline: none; }
  :focus-visible { outline: 3px solid #5B9BD8; outline-offset: 2px; }
  ::selection { background: #CFE1F3; color: ${C.ink}; }
  * { scrollbar-width: thin; scrollbar-color: ${C.greyInk} transparent; }

  .leaflet-container { height: 100%; width: 100%; background: #E9EDF1; font-family: ${FONT}; }
  main:focus-visible, [tabindex="-1"]:focus-visible { outline: none; }
  .leaflet-container:focus-visible { outline-offset: -3px; }
  .leaflet-popup-content-wrapper { background: #fff !important; color: ${C.ink} !important; border-radius: 4px !important; padding: 0 !important; }
  .leaflet-popup-content { margin: 0 !important; line-height: 1.5 !important; }
  .leaflet-container a.leaflet-popup-close-button { color: ${C.ink} !important; width: 36px !important; height: 36px !important; line-height: 36px !important; z-index: 2; }
  .leaflet-bar a, .leaflet-touch .leaflet-bar a { color: ${C.ink}; width: 34px; height: 34px; line-height: 32px; }
  .leaflet-container .leaflet-control-attribution { font-size: 11px; color: ${C.grey}; }
  .cue-tip { position: absolute; z-index: 900; pointer-events: none; background: ${C.ink}; color: #fff; font-size: 13px; line-height: 1.4; padding: 5px 9px; border-radius: 3px; white-space: nowrap; }

  .sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; padding: 0; }

  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .5; } }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  .animate-spin { animation: spin 1s linear infinite; }

  ${glassVars}
  .only-print { display: none; }
  /* Demo mode, see cue/present.js */
  html:not([data-present]) [data-only-present] { display: none; } @media print { html [data-only-present] { display: none; } }
  @media screen { html[data-present] [data-fine], html[data-present] dt:has(+ dd > [data-none]), html[data-present] dd:has(> [data-none]) { display: none !important; } }
  @media print {
    html, body, #root { height: auto !important; min-height: 0 !important; } .only-print { display: inline; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { background: #fff; overflow: visible; } #root > div, #content, #content > div { display: block !important; height: auto !important; overflow: visible !important; }
    .no-print { display: none !important; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
  }
`;
export default GlobalStyles;
