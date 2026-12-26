// Turns a ward's listed interventions into full recommendations.
// Evidence comes from the same tables the map uses. Resources come from
// constants/interventionImpactMap and only where the intervention clearly matches; otherwise
// the field is null and the screen says "Not yet specified". Nothing is estimated here.
import { INTERVENTION_IMPACT_MAP } from '../constants/interventionImpactMap';
import { mapSectorInterventions, getSectorDataByName } from '../services/plannerState';
import { trendWord } from './metrics';

const PLAN = [
  [/fogging/i, 'fogging-campaign'], [/drain/i, 'drain-desilting'], [/health camp/i, 'mobile-health-camp'],
  [/^asha .*surveillance/i, 'disease-surveillance'], [/asha worker mobil/i, 'field-mobilization-asha'], [/alerting|advisory|messaging/i, 'community-advisory'],
];
const DEPT = {
  'Health Dept. (Epidemic Cell)': 'Health Department, Epidemic Cell', 'Health Dept. (Surveillance Unit)': 'Health Department, Surveillance Unit', 'Vector Control Dept.': 'Vector Control Department',
  'Drainage / Civil Works Dept.': 'Drainage and Civil Works Department', 'PR Dept.': 'Public Relations Department', 'Health Dept.': 'Health Department', 'Solid Waste Management (SWM) Dept.': 'Solid Waste Management Department', 'Urban Planning / Slum Improvement Dept.': 'Urban Planning and Slum Improvement Department',
};
export const deptName = (d) => DEPT[d] || d;
export const NOT_SET = 'Not yet specified';
const TITLE = [[/^Hyperlocal (.*) Alerting( System)?$/i, 'Targeted $1 alerts'], [/^Hyperlocal (.*) Advisory$/i, 'Targeted $1 advisory'], [/ \+ /g, ' and '], [/ & /g, ' and '], [/ — /g, ', '], [/ Ramp-up/i, ' increase'], [/ Cadence/i, ' schedule'], [/ Sweep/i, ' programme'], [/ Drive$/i, ' programme'], [/ Priority$/i, '']];
const KEEP = /^(ASHA|ORS|PM2\.5|HRI)$/;
// "Emergency Fogging Campaign" becomes "Emergency fogging campaign".
export const plainName = (n) => TITLE.reduce((s, [a, b]) => s.replace(a, b), n).split(' ').map((w, i) => (KEEP.test(w) || i === 0 ? w : w.toLowerCase())).join(' ');

const kindOf = (n) => (/fog|larva|larvi|source reduction|source check|inspection drive/i.test(n) ? 'vector' : /drain|desilt|pipeline/i.test(n) ? 'drain' : /air|mask|pm2/i.test(n) ? 'air' : /water|chlor|ors|hygiene|vendor/i.test(n) ? 'water' : /hospital|health camp/i.test(n) ? 'clinical' : 'people');
const NEEDS = { vector: ['cases', 'stag', 'reports'], drain: ['stag', 'reports', 'cases'], air: ['cases', 'air'], water: ['cases', 'reports'], clinical: ['cases', 'hri'], people: ['cases', 'reports', 'hri'] };
const LEVEL = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' };

// ok: true supports, false does not support, null no data
export const evidenceFor = (id, name, t) => {
  const s = getSectorDataByName(id); const k = id.toLowerCase(); const stag = t.stag[k]; const n = (t.reports[id] || {}).count || 0; const trend = trendWord(s.trend);
  const all = {
    cases: { ok: trend !== 'Stable', text: `${s.cases} reported ${s.disease.toLowerCase()} ${s.cases === 1 ? 'case' : 'cases'} this week. Trend: ${trend.toLowerCase()}.`, basis: 'Illustrative' },
    hri: { ok: s.hri >= 65, text: `Health Risk Index is ${s.hri} out of 100. The response threshold is 65.`, basis: 'Illustrative' },
    stag: stag ? { ok: stag.level !== 'LOW', text: `Water stagnation risk is ${LEVEL[stag.level].toLowerCase()}.`, basis: 'Modelled' } : { ok: null, text: 'Water stagnation risk is not available for this ward.', basis: 'No data' },
    reports: { ok: n >= 3, text: `${n} community sanitation ${n === 1 ? 'report' : 'reports'} in the last 7 days. Three or more indicate a cluster.`, basis: 'Illustrative' },
    air: { ok: null, text: 'No air quality monitor is connected, so pollution levels cannot be confirmed.', basis: 'No data' },
  };
  return NEEDS[kindOf(name)].map((x) => ({ key: x, ...all[x] }));
};

const none = (v) => (!v || v === 'None' ? 'None required' : v === 'App' ? 'CUE field application' : v);
export const recommendationsFor = (id, tables) => mapSectorInterventions(id).map((a) => {
  const hit = PLAN.find(([re]) => re.test(a.name)); const r = hit && INTERVENTION_IMPACT_MAP[hit[1]]; const q = r && r.resourceRequirements;
  return {
    ...a, title: plainName(a.name), evidence: evidenceFor(id, a.name, tables), assumed: !!r,
    lead: r ? deptName(r.responsibleDepartment) : null, staff: q ? none(q.manpower) : null, vehicles: q ? none(q.vehicles) : null, equipment: q ? none(q.equipment) : null,
    schedule: r ? r.specificTimeline.split(' | ') : null, target: r ? r.target : null, success: r ? r.successMetric.replace(/^>(\d+%)/, 'More than $1') : null,
  };
});
