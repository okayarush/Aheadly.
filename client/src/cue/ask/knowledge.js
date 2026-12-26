// What Ask CUE knows about the wards. The same tables the map uses, so answers match the screen.
import { wardData, wardVulnerabilityData, hospitalData, medicineStockData } from '../../data/unifiedHealthData';
import { WARD_PREDICTIONS } from '../../pages/FutureOverview';
import { WARDS, wardById, profileOf, actionsFor } from '../map/wardModel';
import { RISK } from '../tokens';
import { METRICS, trendWord } from '../metrics';
import { plainName } from '../recommend';

export const idOf = (n) => `Sector-${String(n).padStart(2, '0')}`;
export const numOf = (id) => Number(String(id).slice(-2));
export const DRIVERS = [['waterStagnation', 'Stagnant water'], ['vectorDensity', 'Mosquito density'], ['diseaseBurden', 'Disease burden'], ['heatExposure', 'Heat'], ['sanitationStress', 'Sanitation']];
export const driversOf = (id) => DRIVERS.map(([k, name]) => ({ name, value: wardData[id].hri.breakdown[k] })).sort((a, b) => b.value - a.value);

const STAG = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' }; const STAG_N = { HIGH: 3, MEDIUM: 2, LOW: 1 };
const outlook = (k) => ({ get: (id) => WARD_PREDICTIONS[id][k], show: (v) => `${v}%` });
// get returns a number for sorting; show returns what is printed.
export const MEASURES = {
  hri: { name: 'Health Risk Index', layer: 'hri', get: (id) => wardById[id].hri },
  cases: { name: 'Reported cases', layer: 'disease', get: (id) => profileOf(id).cases },
  reports: { name: 'Community reports, 7 days', layer: 'community', get: (id, t) => (t.reports[id] || {}).count || 0 },
  temperature: { name: 'Surface temperature', layer: 'heat', get: (id, t) => (t.heat[id.toLowerCase()] || {}).meanLst, show: (v) => `${v.toFixed(1)}°C` },
  stagnation: { name: 'Water stagnation risk', layer: 'stagnation', get: (id, t) => STAG_N[(t.stag[id.toLowerCase()] || {}).level], show: (v) => ['', 'Low', 'Medium', 'High'][v] },
  vegetation: { name: 'Vegetation index', layer: 'ndvi', get: (id, t) => (t.ndvi[id.toLowerCase()] || {}).mean, show: (v) => v.toFixed(2) },
  immunisation: { name: 'Immunisation coverage', get: (id) => wardVulnerabilityData[id].vaccination_coverage, show: (v) => `${v}%` },
  elderly: { name: 'Elderly residents', get: (id) => wardVulnerabilityData[id].elderly_percent, show: (v) => `${v}%` },
  conditions: { name: 'Existing health conditions', get: (id) => wardVulnerabilityData[id].comorbidity_burden, show: (v) => `${v}%` },
  vulnerability: { name: 'Vulnerability factor', get: (id) => wardVulnerabilityData[id].vulnerability_multiplier, show: (v) => `${v.toFixed(2)}×` },
  mosquitoes: { name: 'Mosquito density, points in the risk score', get: (id) => wardData[id].hri.breakdown.vectorDensity }, sanitation: { name: 'Sanitation, points in the risk score', get: (id) => wardData[id].hri.breakdown.sanitationStress },
  dengue_outlook: { name: 'Dengue outbreak likelihood', ...outlook('dengue') }, malaria_outlook: { name: 'Malaria outbreak likelihood', ...outlook('malaria') },
  gastro_outlook: { name: 'Gastro outbreak likelihood', ...outlook('gastro') }, respiratory_outlook: { name: 'Respiratory outbreak likelihood', ...outlook('respiratory') },
};
export const showMeasure = (m, id, t) => { const v = MEASURES[m].get(id, t); return v == null ? 'No data' : MEASURES[m].show ? MEASURES[m].show(v) : String(v); };

// Records the endpoint can look values up in: "key name | field=value; field=value". Kept small because it is
// sent with every question. The model refers to figures as {key.field}, and the endpoint fills them in.
const fields = (o) => Object.entries(o).map(([k, v]) => `${k}=${v}`).join('; ');
const sumBy = (list, key, val) => list.reduce((o, x) => ({ ...o, [key(x)]: (o[key(x)] || 0) + val(x) }), {});
export function buildData(t, asked = '', wardId = null) {
  // Leave out what an English question clearly does not need. Other languages always get everything.
  const other = /[^\s!-~‘’“”–—]/.test(asked); const care = other || /hospital|bed|icu|medic|stock|drug|ors|supply|suppl|admit|clinic|city|summary|brief/i.test(asked);
  const named = [...asked.matchAll(/\b(\d{1,2})\b/g)].map((m) => Number(m[1])); const acts = WARDS.filter((w, i) => named.includes(numOf(w.id)) || w.id === wardId || (!named.length && !wardId && i < 5) || (other && i < 8));
  const row = (w) => {
    const { id } = w; const p = profileOf(id); const b = wardData[id].hri.breakdown; const s = t.stag[id.toLowerCase()]; const show = (m) => showMeasure(m, id, t);
    return `w${numOf(id)} ${w.label || w.no} | ${fields({ hri: w.hri, risk: RISK[w.level].word, disease: p.disease, cases: p.cases, trend: trendWord(p.trend), main_causes: driversOf(id).slice(0, 2).map((d) => d.name.toLowerCase()).join(' and '), reports: show('reports'), temp: show('temperature'), stagnation: s ? STAG[s.level] : 'No data', veg: show('vegetation'), vuln: show('vulnerability'), immun: show('immunisation'), elderly: show('elderly'), chronic: show('conditions'),
      water: b.waterStagnation, mosq: b.vectorDensity, dis: b.diseaseBurden, heat: b.heatExposure, sanit: b.sanitationStress, dengue: show('dengue_outlook'), malaria: show('malaria_outlook'), gastro: show('gastro_outlook'), resp: show('respiratory_outlook') })}`;
  };
  const total = (m) => WARDS.reduce((a, w) => a + MEASURES[m].get(w.id, t), 0); const hospitals = Object.values(hospitalData); const byDisease = sumBy(WARDS.map((w) => profileOf(w.id)), (p) => `${p.disease.toLowerCase()}_cases`, (p) => p.cases);
  return [
    'WARDS, highest risk first. cases = leading disease, this week. reports = community reports, 7 days. temp = land surface. water/mosq/dis/heat/sanit = points each cause adds; together they make the HRI. dengue/malaria/gastro/resp = outbreak likelihood.', ...WARDS.map(row),
    `city Solapur | ${fields({ wards: WARDS.length, need_response: WARDS.filter((w) => w.hri >= 65).length, avg_hri: Math.round(total('hri') / WARDS.length), cases: total('cases'), ...byDisease, reports: total('reports'), free_beds: hospitals.reduce((a, h) => a + h.totalBeds - h.occupied, 0), free_icu: hospitals.reduce((a, h) => a + h.icu.available, 0) })}`,
    ...(care ? ['HOSPITALS', ...hospitals.map((h, i) => `h${i + 1} ${h.name} | ${fields({ ward: numOf(h.ward), beds: h.totalBeds, free_beds: h.totalBeds - h.occupied, free_icu: h.icu.available, icu: h.icu.total })}`),
    'MEDICINE STOCK', ...medicineStockData.map((m, i) => `m${i + 1} ${m.name} | ${fields({ days_left: m.daysLeft, status: m.status.toLowerCase() })}`)] : ['HOSPITALS and MEDICINE STOCK exist but are not shown for this question.']),
    'ACTIONS for some wards (projected HRI points lower, untested assumption). The app can draw them for any ward with view "actions".', ...acts.map((w) => `a${numOf(w.id)}: ${actionsFor(w.id).map((a) => `${plainName(a.name)}${a.hriReduction ? ` ${a.hriReduction}` : ''}`).join('; ')}`),
    `NOTES: HRI: ${METRICS.hri.def} Stagnation is modelled from satellite data and can differ from the water points, which were set for the demonstration.`,
  ].join('\n');
}

// Answers for the most common questions when the service cannot be reached. Anything else is declined, not guessed.
export function localAnswer(q, wardId, t) {
  const s = q.toLowerCase(); const named = [...s.matchAll(/(?:ward|sector)[\s-]*0?(\d{1,2})/g)].map((m) => Number(m[1])).filter((n) => n >= 1 && n <= 16);
  const ids = named.length ? named.map(idOf) : wardId ? [wardId] : []; const base = { detail: '', draft: '', source: 'data', metric: 'hri', urgent: false, followups: [], limited: true };
  if (/fever|pain|bleed|breath|sick|symptom|vomit|my (child|son|daughter|mother|father)/.test(s)) return { ...base, source: 'none', view: 'none', wards: [], answer: 'I can’t answer health questions right now. Please contact a doctor, or call 108 in an emergency.' };
  if (named.length > 1) return { ...base, view: 'compare', wards: named.slice(0, 3), answer: `${wardById[[...ids].sort((a, b) => wardById[b].hri - wardById[a].hri)[0]].no} has the higher risk score.` };
  if (ids.length && /\bwhat (should|to|can)|intervention|action|recommend|\bplan\b/.test(s)) return { ...base, view: 'actions', wards: [numOf(ids[0])], answer: `These are the recommended actions for ${wardById[ids[0]].no}.` };
  if (ids.length && /why|risk|status|driv|cause/.test(s)) { const d = driversOf(ids[0]); return { ...base, view: 'drivers', wards: [numOf(ids[0])], answer: `${d[0].name} and ${d[1].name.toLowerCase()} add the most to ${wardById[ids[0]].no}’s score.` }; }
  if (/(which|top|worst|highest|most).*(ward|risk)|highest-risk/.test(s) && !/case|dengue|report|heat|hot|temp|vaccin|immun|elder|bed|hospital|water/.test(s)) { const top = WARDS.slice(0, 5); return { ...base, view: 'ranking', wards: top.map((w) => numOf(w.id)), answer: `${top[0].no} has the highest health risk, followed by ${top[1].no}.` }; }
  return null;
}
