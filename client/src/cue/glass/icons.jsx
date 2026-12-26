// One line-icon set for the glass screens: Tabler outlines, plus a mosquito drawn to match.
// Icons always sit beside a text label, so they are hidden from screen readers.
import React from 'react';
import { TbBellRinging, TbBuildingHospital, TbBucketDroplet, TbDroplet, TbFaceMask, TbFlask, TbGauge, TbHeartbeat, TbHomeHeart, TbLeaf, TbLungs, TbMessageReport, TbOld, TbRipple, TbShieldHalf, TbShovel, TbSpray, TbStethoscope, TbSun, TbTemperature, TbToiletPaper, TbTrash, TbTrashX, TbVaccine, TbVirus, TbWaveSine, TbWind } from 'react-icons/tb';

export const Mosquito = ({ size = 18, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...rest}>
    <path d="M12 1.5V6M12 9.5v11" /><circle cx="12" cy="7.7" r="1.8" fill="currentColor" />
    <path d="M11.5 10.5C8 11 3 14 2.5 17.5c3.5.5 7.5-2.5 9-6M12.5 10.5c3.5.5 8.5 3.5 9 7-3.5.5-7.5-2.5-9-6" /><path d="M10 9L5.5 8 3 4M14 9l4.5-1L21 4" />
  </svg>
);

export const LAYER_ICON = { hri: TbGauge, disease: TbVirus, community: TbMessageReport, heat: TbTemperature, stagnation: TbRipple, ndvi: TbLeaf };
export const ISSUE_ICONS = { 'Uncollected Garbage': TbTrash, 'Open Drain / Sewage': TbWaveSine, 'Stagnant Water': TbRipple, 'Overflowing Public Bin': TbTrashX, 'Broken Public Toilet': TbToiletPaper };
export const VULN_ICON = { vuln: TbShieldHalf, vacc: TbVaccine, elderly: TbOld, comorbid: TbHeartbeat };

export const diseaseIcon = (n) => (/dengue|malaria|chikun/i.test(n) ? Mosquito : /cholera|typhoid|diarr/i.test(n) ? TbDroplet : /respir|influenza|ari\b|ili\b/i.test(n) ? TbLungs : /heat/i.test(n) ? TbSun : TbVirus);
const ACTION = [
  [/fog/i, TbSpray], [/chlorin/i, TbFlask], [/drain|desilt|pipeline/i, TbShovel], [/larv|source (reduction|check)|container/i, TbBucketDroplet],
  [/mask/i, TbFaceMask], [/air|pm2/i, TbWind], [/alert|advisory|messag/i, TbBellRinging], [/hospital/i, TbBuildingHospital],
  [/asha|household|inspection|surveillance/i, TbHomeHeart], [/water|isolation|ors/i, TbDroplet], [/health camp|vendor/i, TbStethoscope],
];
export const actionIcon = (n) => (ACTION.find(([re]) => re.test(n)) || [0, TbStethoscope])[1];
