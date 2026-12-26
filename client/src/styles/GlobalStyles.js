import { createGlobalStyle } from 'styled-components';
import { C, FONT } from '../cue/tokens';

const GlobalStyles = createGlobalStyle`
  *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
  html { font-size: 16px; -webkit-text-size-adjust: 100%; }
  body {
    font-family: ${FONT}; font-weight: 500; line-height: 1.5; color: ${C.ink}; background: ${C.cream};
    -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; overflow-x: hidden;
  }
  h1, h2, h3, h4, h5, h6 { font-weight: 800; line-height: 1.12; letter-spacing: -0.03em; text-wrap: balance; }
  h1 { font-size: 2.5rem; font-weight: 900; } h2 { font-size: 2rem; } h3 { font-size: 1.5rem; } h4 { font-size: 1.2rem; }
  p { text-wrap: pretty; }
  a { color: inherit; }
  img { max-width: 100%; }
  button { font-family: inherit; cursor: pointer; border: 0; border-radius: 0; padding: 0.75rem 1.25rem; font-weight: 600; }
  button:disabled { cursor: not-allowed; }
  input, select, textarea { font-family: inherit; font-size: 1rem; border: 1.5px solid ${C.line}; border-radius: 0; padding: 0.75rem; background: #fff; color: ${C.ink}; }

  :focus { outline: none; }
  :focus-visible { outline: 3px solid ${C.orange}; outline-offset: 2px; box-shadow: 0 0 0 2px ${C.ink}; }
  ::selection { background: ${C.orange}; color: ${C.ink}; }
  * { scrollbar-width: thin; scrollbar-color: ${C.greyInk} transparent; }

  .leaflet-container { height: 100%; width: 100%; background: ${C.ink}; font-family: ${FONT}; }
  .leaflet-container:focus-visible { outline-offset: -3px; }
  .leaflet-popup-content-wrapper { background: ${C.ink2} !important; color: ${C.cream} !important; border-radius: 0 !important; box-shadow: 0 0 0 1px ${C.inkLine} !important; padding: 0 !important; }
  .leaflet-popup-content { margin: 0 !important; line-height: 1.5 !important; }
  .leaflet-popup-tip-container { display: none !important; }
  .leaflet-container a.leaflet-popup-close-button { color: ${C.cream} !important; width: 36px !important; height: 36px !important; line-height: 36px !important; z-index: 2; }
  .leaflet-bar, .leaflet-touch .leaflet-bar { border: 0 !important; box-shadow: none !important; }
  .leaflet-bar a, .leaflet-touch .leaflet-bar a { background: ${C.ink2}; color: ${C.cream}; border-radius: 0 !important; border: 1px solid ${C.inkLine}; border-bottom-width: 0; width: 40px; height: 40px; line-height: 38px; font-weight: 700; }
  .leaflet-bar a:last-child { border-bottom-width: 1px; }
  .leaflet-bar a:hover, .leaflet-bar a:focus { background: ${C.ink3}; color: ${C.cream}; }
  .leaflet-container .leaflet-control-attribution { background: ${C.ink}; color: ${C.greyInk}; font-size: 10px; padding: 2px 6px; }
  .leaflet-container .leaflet-control-attribution a { color: ${C.greyInk}; }
  .cue-tiles { filter: sepia(.35) brightness(1.25) contrast(.92); }

  .sr-only { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; padding: 0; }

  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .5; } }
  @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  .animate-spin { animation: spin 1s linear infinite; }

  @media print {
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { background: #fff; }
    .no-print { display: none !important; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
  }
`;
export default GlobalStyles;
