import { useEffect, useState } from 'react';
import { DiseaseDataManager } from '../utils/DiseaseDataManager';
import { CommunitySanitationManager } from '../utils/CommunitySanitationManager';
import { CommunityIntelligenceManager } from '../utils/CommunityIntelligenceManager';
import { EnvironmentalDataManager } from '../utils/EnvironmentalDataManager';

// The ward tables shared by the overview, map and planning screens. Keys: disease and reports by
// "Sector-01"; heat, stag and ndvi by "sector-01".
export default function useWardData() {
  const [t, setT] = useState({ disease: {}, heat: {}, stag: {}, ndvi: {}, reports: {} });
  useEffect(() => {
    let on = true;
    CommunitySanitationManager.initializeData(); CommunityIntelligenceManager.refresh();
    const read = () => setT((x) => ({ ...x, disease: DiseaseDataManager.getWardAggregates(), reports: CommunityIntelligenceManager.getRiskTable() }));
    read(); window.addEventListener('urbanome-data-update', read);
    EnvironmentalDataManager.initialize().then(() => on && setT((x) => ({ ...x, heat: EnvironmentalDataManager.getAllHeatData() || {}, stag: EnvironmentalDataManager.getAllStagnationData() || {}, ndvi: EnvironmentalDataManager.getAllNDVIData() || {} })));
    return () => { on = false; window.removeEventListener('urbanome-data-update', read); };
  }, []);
  return t;
}
