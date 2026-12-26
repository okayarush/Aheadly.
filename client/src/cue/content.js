// Copy shared by the landing page and the "Understand" pages.
import { C } from './tokens';

// Proposed share of the score per source. The demo's ward scores are authored, not computed from these.
export const STREAMS = [
  { n: 'ASHA surveys', w: 31, c: C.orange, why: 'Health workers hear about a fever before a clinic does, so they carry the most weight.' },
  { n: 'Hospital reports', w: 24, c: C.ink, why: 'Confirmed cases are the most certain signal, but they arrive late.' },
  { n: 'Satellite', w: 22, c: '#4A423B', why: 'Heat and thin vegetation show where conditions suit disease.' },
  { n: 'Community reports', w: 14, c: C.grey, why: 'Residents point to the exact drain or puddle.' },
  { n: 'Government programmes', w: 6, c: '#918A80', why: 'Low vaccine coverage raises the starting risk of a ward.' },
  { n: 'Weather', w: 3, c: '#B5ADA2', why: 'Rain and humidity move the whole city, so they separate wards least.' },
];

export const PROBLEMS = [
  {
    t: 'Health data sits in silos', q: 'Hospitals, clinics, labs and programmes each keep their own records. Nobody sees a whole ward.',
    now: 'One map and one score per ward, with cases, heat, water and resident reports side by side.', next: 'A direct feed from hospital records into the score.',
    links: [['/digital-twin', 'Ward map'], ['/data-sources', 'Data sources']],
  },
  {
    t: 'Outbreaks are found late', q: 'By the time cases are confirmed, the disease has already moved through the ward.',
    now: 'A replay of one outbreak and a forecast view, both with illustrative numbers.', next: 'A trained forecasting model, tested against past outbreaks.',
    links: [['/FutureOverview', 'Forecast and replay'], ['/scientific-validation', 'Scientific basis']],
  },
  {
    t: 'Residents have few tools', q: 'Reporting a blocked drain, checking a symptom or tracking a vaccine means separate visits.',
    now: 'Sanitation reports, a symptom checker, vaccination tracking and an SOS screen.', next: 'Connections to real clinics and emergency services.',
    links: [['/community', 'Community portal'], ['/asha-welcome', 'ASHA field app']],
  },
  {
    t: 'Hospitals run on paper', q: 'Beds, equipment and medicine stock are tracked by hand and shared slowly.',
    now: 'Bed, stock and handover screens in the hospital portal, filled with demo data.', next: 'Bed and stock levels read directly from each hospital.',
    links: [['/hospital', 'Hospital portal']],
  },
];
