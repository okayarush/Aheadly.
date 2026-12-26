// CUE design tokens. Single source of truth for colour, type and motion.
export const C = {
  ink: '#14110F',
  ink2: '#1D1916',
  ink3: '#292420',
  inkLine: '#3D362F',
  cream: '#FCF8F3',
  cream2: '#F5EEE4',
  line: '#E6DFD4',
  grey: '#6B655E',      // secondary text on cream only
  greyInk: '#B0A89E',   // secondary text on ink only
  orange: '#FE9106',    // shapes and fills; never text on cream
  slate: '#75839A',
  amber: '#F7BE45',
  red: '#DE2E29',
  redText: '#FF7A6E',   // red as text on ink
  redDeep: '#B3201C',   // red as text on cream
  teal: '#17B8A0',      // reserved: cooled / acted on
  tealDeep: '#0B6B5D',  // teal as text on cream
  field: '#A9C1DE',     // field-signal comets on ink
};

export const RISK = {
  LOW: { word: 'Low', color: C.slate, on: C.ink },
  MODERATE: { word: 'Moderate', color: C.amber, on: C.ink },
  HIGH: { word: 'High', color: C.orange, on: C.ink },
  CRITICAL: { word: 'Severe', color: C.red, on: '#FFFFFF' },
  ACTED: { word: 'Acted on', color: C.teal, on: C.ink },
};

// Same thresholds the app already used on the HRI layer.
export const bandForScore = (s) =>
  s >= 80 ? 'CRITICAL' : s >= 65 ? 'HIGH' : s >= 45 ? 'MODERATE' : 'LOW';

export const FONT = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Devanagari', sans-serif";

export const EASE = {
  attack: [0.16, 1, 0.3, 1],
  slam: [0.2, 0.9, 0.1, 1],
  soft: [0.33, 0, 0.2, 1],
};

export const BP = { mobile: 640, tablet: 1024 };
