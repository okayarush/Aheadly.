// One definition per metric, used wherever that metric is shown.
export const METRICS = {
  hri: { name: 'Health Risk Index (HRI)', unit: 'out of 100', period: 'Demonstration dataset', source: 'Set by the project team for demonstration', basis: 'Illustrative', def: 'Relative public health risk of a ward. 0 is the lowest risk and 100 the highest. Wards at 65 or above are flagged for a response.' },
  cases: { name: 'Reported cases', unit: 'cases', period: 'Current week', source: 'Sample hospital records', basis: 'Illustrative', def: 'Cases of the ward’s leading disease reported by hospitals this week. Suspected cases that never reach a hospital are not counted.' },
  lst: { name: 'Land surface temperature', unit: '°C', period: 'Date not recorded in the file', source: 'Satellite thermal data file', basis: 'Measured', def: 'Average temperature of the ground, roofs and roads as seen by satellite. It is usually higher than air temperature.' },
  ndvi: { name: 'Vegetation index (NDVI)', unit: 'scale 0 to 1', period: '2023', source: 'Sentinel-2 satellite file', basis: 'Measured', def: 'Density of plant cover. Values under 0.25 indicate sparse vegetation and more retained heat.' },
  stag: { name: 'Water stagnation risk', unit: '', period: '2023 inputs', source: 'Rule using vegetation and ward area', basis: 'Modelled', def: 'Likelihood that water collects and stays after rain. No rain gauge or water sensor is involved.' },
  reports: { name: 'Community reports', unit: 'reports', period: 'Last 7 days', source: 'Sample reports, plus reports submitted in this demonstration', basis: 'Illustrative', def: 'Sanitation problems reported by residents in the ward: garbage, open drains, standing water and toilets.' },
  vuln: { name: 'Vulnerability factor', unit: '× city average', period: 'Demonstration dataset', source: 'Set by the project team', basis: 'Illustrative', def: 'How much more likely residents are to suffer serious illness. 1.00 is the city average.' },
  vacc: { name: 'Immunisation coverage', unit: '% of residents', period: 'Demonstration dataset', source: 'Set by the project team', basis: 'Illustrative', def: 'Share of residents with scheduled vaccines up to date.' },
  elderly: { name: 'Elderly residents', unit: '% of residents', period: 'Demonstration dataset', source: 'Set by the project team', basis: 'Illustrative', def: 'Share of residents aged 60 or over.' },
  comorbid: { name: 'Existing health conditions', unit: '% of residents', period: 'Demonstration dataset', source: 'Set by the project team', basis: 'Illustrative', def: 'Share of residents with a long-term condition that raises the risk of serious illness.' },
};
export const BASIS = { Measured: 'Read from a satellite file', Modelled: 'Calculated by a rule from measured inputs', Illustrative: 'Written for this demonstration' };
export const TREND = { OUTBREAK: 'Rapidly rising', RISING: 'Rising', STABLE: 'Stable' };
export const trendWord = (t) => TREND[String(t || '').toUpperCase()] || (/outbreak|surge/i.test(t) ? TREND.OUTBREAK : /rising/i.test(t) ? TREND.RISING : TREND.STABLE);
