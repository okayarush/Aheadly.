// Copy shared by the reference pages.
// Proposed share of the index per source. Demonstration scores are authored, not computed from these.
export const STREAMS = [
  { n: 'ASHA household surveys', w: 31, why: 'Field staff learn of a fever before a clinic does, so surveys carry the most weight.' },
  { n: 'Hospital case reports', w: 24, why: 'Confirmed cases are the most certain input, but they arrive late.' },
  { n: 'Satellite observations', w: 22, why: 'Heat and sparse vegetation show where conditions favour disease.' },
  { n: 'Community reports', w: 14, why: 'Residents identify the exact location of a drain or standing water.' },
  { n: 'Government programmes', w: 6, why: 'Low immunisation coverage raises a ward’s starting risk.' },
  { n: 'Weather', w: 3, why: 'Rain and humidity affect the whole city, so they separate wards least.' },
];
export const PROBLEMS = [
  { t: 'Health records are held separately', q: 'Hospitals, clinics, laboratories and programmes keep their own records. No office sees a complete picture of one ward.', now: 'One index and one map per ward, with cases, temperature, water and community reports side by side.', next: 'A direct feed from hospital records into the index.', links: [['/digital-twin', 'Ward risk map'], ['/data-sources', 'Data sources']] },
  { t: 'Outbreaks are identified late', q: 'By the time cases are confirmed, disease has often spread through the ward.', now: 'A forecast view and a response scenario, both with illustrative values.', next: 'A trained forecasting model, tested against past outbreaks.', links: [['/FutureOverview', 'Outbreak forecast'], ['/scientific-validation', 'Research basis']] },
  { t: 'Residents have few reporting channels', q: 'Reporting a blocked drain, checking a symptom or tracking a vaccine needs separate visits.', now: 'Sanitation reports, symptom guidance, vaccination tracking and an emergency contact screen.', next: 'Links to clinics and emergency services.', links: [['/community', 'Residents’ portal'], ['/asha-welcome', 'ASHA field portal']] },
  { t: 'Hospital capacity is tracked by hand', q: 'Beds, equipment and medicine stock are recorded manually and shared slowly.', now: 'Bed, stock and handover screens in the hospital portal, with demonstration data.', next: 'Bed and stock levels read directly from each hospital.', links: [['/hospital', 'Hospital portal']] },
];
