// CUE design tokens. Neutral surfaces, navy structure, one action blue.
// Colour beyond that is reserved for risk status.
export const C = {
  ink: '#16283A',       // text and structural navy
  ink2: '#1D3348',
  ink3: '#2A435C',
  inkLine: '#3D566F',
  cream: '#FFFFFF',     // page surface, and text on navy
  cream2: '#F3F5F8',    // recessed surface
  line: '#D3DAE2',
  grey: '#52606E',      // secondary text on light surfaces
  greyInk: '#BCC8D4',   // secondary text on navy
  action: '#1D5A96',    // buttons, links, selection
  actionDark: '#164876',
  actionSoft: '#E8F0F8',
  orange: '#FE9106',    // logo only
  slate: '#B7C8D8',
  amber: '#F1D79A',
  red: '#B3372C',
  redText: '#F3B5AE',
  redDeep: '#9E2B21',
  teal: '#2C7A6B',      // positive status: completed, in plan
  tealDeep: '#1F6256',
  field: '#4C7FB0',
};

// Five display bands. The four scoring thresholds (45, 65, 80) are unchanged;
// scores under 30 are shown separately so very low wards can be told apart.
export const RISK = {
  MINIMAL: { word: 'Very low', color: '#DFE8F0', on: C.ink, range: '0 to 29' },
  LOW: { word: 'Low', color: C.slate, on: C.ink, range: '30 to 44' },
  MODERATE: { word: 'Moderate', color: C.amber, on: C.ink, range: '45 to 64' },
  HIGH: { word: 'High', color: '#E2985A', on: C.ink, range: '65 to 79' },
  CRITICAL: { word: 'Severe', color: C.red, on: '#FFFFFF', range: '80 to 100' },
};
export const BANDS = ['MINIMAL', 'LOW', 'MODERATE', 'HIGH', 'CRITICAL'];
export const bandForScore = (s) => (s >= 80 ? 'CRITICAL' : s >= 65 ? 'HIGH' : s >= 45 ? 'MODERATE' : s >= 30 ? 'LOW' : 'MINIMAL');

export const FONT = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Devanagari', sans-serif";
export const EASE = { attack: [0.2, 0, 0, 1] };
export const BP = { mobile: 640, tablet: 1024 };
