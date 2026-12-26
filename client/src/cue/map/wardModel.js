// Read-only view over the app's existing ward data. No scoring happens here.
import { SECTOR_HEALTH_PROFILES, SECTOR_SELECTOR_OPTIONS, mapSectorInterventions } from '../../services/plannerState';
import { hospitalData } from '../../data/unifiedHealthData';
import { RISK, bandForScore } from '../tokens';

export const wardNo = (id) => String(id || '').replace(/^Sector-/i, 'Ward ');
export const WARDS = SECTOR_SELECTOR_OPTIONS.map((o) => ({
  id: o.name, no: wardNo(o.name), label: /^sector/i.test(o.label || '') ? '' : o.label, hri: o.hri, level: bandForScore(o.hri),
}));
export const wardById = Object.fromEntries(WARDS.map((w) => [w.id, w]));
export const profileOf = (id) => SECTOR_HEALTH_PROFILES[id];
export const actionsFor = (id) => mapSectorInterventions(id);

export const hriValues = (overrides = {}) => Object.fromEntries(WARDS.map((w) => {
  const o = overrides[w.id];
  const level = o ? o.level : w.level;
  return [w.id, { color: RISK[level].color, label: o ? o.score : w.hri, word: RISK[level].word, level, acted: !!(o && o.level === 'ACTED') }];
}));

export const HOSPITALS = Object.values(hospitalData).filter((h) => h.coordinates)
  .map((h) => ({ kind: 'hospital', name: h.name, ward: h.ward, lat: h.coordinates.lat, lng: h.coordinates.lng, ping: 0 }));

// Schematic position beside the city, not a real address.
export const CONTROL_ROOM = { kind: 'control', name: 'Control room', lat: 17.6, lng: 75.832 };

export const signalSources = (id, field) => {
  const near = field.wards.filter((w) => w.id !== id).slice(0, 16);
  const pick = (n) => near[(parseInt(id.slice(-2), 10) * n) % near.length];
  return [
    { type: 'satellite', from: 'sky' },
    ...HOSPITALS.slice(0, 2).map((h) => ({ type: 'hospital', from: [h.lng, h.lat] })),
    { type: 'field', from: pick(3).id },
    { type: 'field', from: pick(7).id },
  ];
};

let geoPromise;
export const loadGeo = () => {
  geoPromise = geoPromise || Promise.all([
    fetch('/solapur_wards.geojson').then((r) => r.json()),
    fetch('/solapur_city_boundary.geojson').then((r) => r.json()),
  ]).then(([w, b]) => ({ wards: w, features: w.features.map((f) => ({ id: f.properties.Name, geometry: f.geometry })), boundary: b.features[0].geometry }))
    .catch((e) => { geoPromise = null; throw e; });
  return geoPromise;
};
