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

export const hriValues = () => Object.fromEntries(WARDS.map((w) => [w.id, { color: RISK[w.level].color, label: w.hri, word: RISK[w.level].word, level: w.level }]));
export const wardName = (id) => { const w = wardById[id]; return w ? `${w.no}${w.label ? `, ${w.label}` : ''}` : wardNo(id); };

export const HOSPITALS = Object.values(hospitalData).filter((h) => h.coordinates)
  .map((h) => ({ kind: 'hospital', name: h.name, ward: h.ward, lat: h.coordinates.lat, lng: h.coordinates.lng }));

let geoPromise;
export const loadGeo = () => {
  geoPromise = geoPromise || Promise.all([
    fetch('/solapur_wards.geojson').then((r) => r.json()),
    fetch('/solapur_city_boundary.geojson').then((r) => r.json()),
  ]).then(([w, b]) => ({ wards: w, features: w.features.map((f) => ({ id: f.properties.Name, geometry: f.geometry })), boundary: b.features[0].geometry }))
    .catch((e) => { geoPromise = null; throw e; });
  return geoPromise;
};
