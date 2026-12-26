// Everything the landing page shows about a ward, with its provenance.
import { wardData } from '../data/unifiedHealthData';

// Measured. Ward means from public/Solapur_Ward_Heat_Stress_LST.csv (°C, date not recorded)
// and public/Solapur_Wardwise_NDVI_2023.csv. Inlined because the CSVs carry full geometry.
const LST = [44.3, 43.9, 44.8, 44.1, 43.9, 43.7, 45.0, 43.6, 44.0, 43.4, 43.4, 44.6, 43.7, 43.2, 43.3, 43.0];
const NDVI = [0.211, 0.17, 0.167, 0.127, 0.148, 0.171, 0.166, 0.188, 0.221, 0.246, 0.187, 0.212, 0.137, 0.193, 0.168, 0.211];

export const SIGNALS = [
  { key: 'heatExposure', name: 'Heat exposure', short: 'Heat', text: 'Hot roofs and roads warm the places mosquitoes develop, and strain people directly.' },
  { key: 'waterStagnation', name: 'Water stagnation', short: 'Water', text: 'Blocked drains and standing water give mosquitoes somewhere to breed.' },
  { key: 'vectorDensity', name: 'Vector density', short: 'Vectors', text: 'Heat, water and vegetation together show where mosquitoes are likely to thrive.' },
  { key: 'diseaseBurden', name: 'Disease burden', short: 'Disease', text: 'Hospital cases and ASHA surveys confirm what is already circulating.' },
  { key: 'sanitationStress', name: 'Sanitation stress', short: 'Sanitation', text: 'Residents report the garbage, open drains and puddles a satellite cannot see.' },
];

// Illustrative. HRI is the plain sum of the five signal scores.
export const WARDS = Object.values(wardData).map((w) => {
  const n = parseInt(w.id.slice(-2), 10);
  const place = (/\((.+)\)/.exec(w.displayName || '') || [])[1] || '';
  return { id: w.id, n, no: `Ward ${String(n).padStart(2, '0')}`, place, hri: w.hri.total, parts: SIGNALS.map((s) => w.hri.breakdown[s.key]), lst: LST[n - 1], ndvi: NDVI[n - 1] };
});
export const BY_ID = Object.fromEntries(WARDS.map((w) => [w.id, w]));
export const RANKED = [...WARDS].sort((a, b) => b.hri - a.hri);
export const STAR = 'Sector-12';
export const PART_MAX = Math.max(...WARDS.flatMap((w) => w.parts));

// Same thresholds as the rest of CUE (45, 65, 80). Colours are tuned for the dark stage:
// low risk recedes into the ground, high risk comes forward.
export const BANDS = [
  { key: 'low', word: 'Low', range: 'Below 45', min: 0, color: '#3B5874' },
  { key: 'moderate', word: 'Moderate', range: '45 to 64', min: 45, color: '#D8B667' },
  { key: 'high', word: 'High', range: '65 to 79', min: 65, color: '#E8894A' },
  { key: 'severe', word: 'Severe', range: '80 and over', min: 80, color: '#D9483B' },
];
export const bandOf = (s) => [...BANDS].reverse().find((b) => s >= b.min);
