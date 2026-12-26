// Copy shared by the reference pages.
// The index inputs, in equal parts. The demonstration ward scores are authored, not computed from these.
export const STREAMS = [
  { id: 'hms', n: 'Recent cases', src: 'hospital case reports', why: 'Outbreaks tend to follow recent cases nearby. From hospital case reports.' },
  { id: 'nasa', n: 'Surface heat', src: 'satellite observations', why: 'Warm conditions speed up mosquito breeding. From satellite surface temperature.' },
  { id: 'weather', n: 'Moisture', src: 'weather', why: 'Rain, humidity and wet soil leave standing water. From weather data.' },
];
// Shown beside the index and never scored: there was no data to test a weight for them.
export const FIELD_CHECKS = ['ASHA household surveys', 'Community reports', 'Government programmes'];
// Results of data-processing/hri-validation (RESULTS.md). v is the test score (AUC x 100, rounded).
export const TESTED = {
  districts: 684, train: '2009 to 2015', test: '2016 to 2019', url: 'https://zenodo.org/records/14580510',
  scores: [
    { n: 'Past outbreaks, season and current conditions', v: 81, note: 'Planned, needs past ward records' },
    { n: 'Past outbreaks and season', v: 78, note: 'Comparison' },
    { n: 'Heat, moisture and recent cases, equal parts', v: 73, note: 'Index design', on: true },
    { n: 'Our earlier weights', v: 69, note: 'Replaced' },
    { n: 'Season only', v: 65, note: 'Comparison' },
  ],
};
export const PROBLEMS = [
  { t: 'Health records are held separately', q: 'Hospitals, clinics, laboratories and programmes keep their own records. No office sees a complete picture of one ward.', now: 'One index and one map per ward, with cases, temperature, water and community reports side by side.', next: 'A direct feed from hospital records into the index.', links: [['/digital-twin', 'Ward risk map'], ['/data-sources', 'Data sources']] },
  { t: 'Outbreaks are identified late', q: 'By the time cases are confirmed, disease has often spread through the ward.', now: 'A forecast view and a response scenario, both with illustrative values.', next: 'A trained forecasting model, tested against past outbreaks.', links: [['/FutureOverview', 'Outbreak forecast'], ['/scientific-validation', 'Research basis']] },
  { t: 'Residents have few reporting channels', q: 'Reporting a blocked drain, checking a symptom or tracking a vaccine needs separate visits.', now: 'Sanitation reports, symptom guidance, vaccination tracking and an emergency contact screen.', next: 'Links to clinics and emergency services.', links: [['/community', 'Residents’ portal'], ['/asha-welcome', 'ASHA field portal']] },
  { t: 'Hospital capacity is tracked by hand', q: 'Beds, equipment and medicine stock are recorded manually and shared slowly.', now: 'Bed, stock and handover screens in the hospital portal, with demonstration data.', next: 'Bed and stock levels read directly from each hospital.', links: [['/hospital', 'Hospital portal']] },
];
