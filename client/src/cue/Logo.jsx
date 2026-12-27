import React from 'react';
import { C } from './tokens';

// The three letters, shared with the portal loading screen.
export const LETTERS = [
  'M575 200H750C800 200 834 230 834 262V280H776V272C776 262 760 256 745 256H600C565 256 545 280 545 315C545 350 565 372 600 372H745C760 372 776 366 776 356V348H834V366C834 400 800 429 750 429H575C520 429 482 385 482 315C482 245 520 200 575 200Z',
  'M854 201H916V330C916 355 935 371 960 371H1055C1080 371 1099 355 1099 330V201H1161V345C1161 395 1125 430 1068 430H945C890 430 854 395 854 345Z',
  'M1185 200H1485V254H1249V291H1463V337H1249V373H1485V429H1185Z',
];

export default function Logo({ height = 28, color = C.ink, title = 'CUE' }) {
  return (
    <svg viewBox="480 198 1114 234" height={height} width={(height * 1114) / 234} role="img" aria-label={title} style={{ display: 'block', flexShrink: 0 }}>
      <g fill={color}>
        {LETTERS.map((d) => <path key={d} d={d} />)}
      </g>
      <rect x="1513" y="351" width="79" height="78" fill={C.orange} />
    </svg>
  );
}

// The logo with its tagline underneath. Text takes the colour of its surroundings.
export function LogoWithTagline({ height = 22, color = 'currentColor', size = 10.5 }) {
  return (
    <span style={{ display: 'inline-block' }}>
      <Logo height={height} color={color} />
      <span style={{ display: 'block', marginTop: 6, fontSize: size, lineHeight: 1.2, fontWeight: 500, letterSpacing: 0, whiteSpace: 'nowrap', color, opacity: 0.78 }}>Made in the world of <b style={{ fontWeight: 700 }}>ARVA</b></span>
    </span>
  );
}

export function MadeByArva({ color = C.grey }) {
  return (
    <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color }}>
      Made in the world of <b style={{ fontWeight: 900 }}>ARVA</b>
    </span>
  );
}
