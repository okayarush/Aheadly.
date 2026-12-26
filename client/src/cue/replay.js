// The Day 0 to 14 outbreak story as data. Scores use the same 0 to 100 scale as the map.
// Day 6 (73) and Day 14 with action (43) match Ward 12's score and projection in plannerState.
export const REPLAY_WARD = 'Sector-12';
export const REPLAY_DAYS = 14;
export const THRESHOLD = 65;
const COMMON = [[0, 25], [3, 38], [5, 52], [6, 73]];
export const PATHS = { act: [...COMMON, [7, 74], [10, 58], [14, 43]], wait: [...COMMON, [9, 82], [14, 90]] };
export const CASES = { act: [[0, 0], [7, 0], [9, 3], [14, 8]], wait: [[0, 0], [7, 0], [9, 47], [14, 140]] };
export const EVENTS = {
  common: [
    { day: 0, kind: 'satellite', title: 'Heat and low vegetation recorded', text: 'Surface temperature reaches 38.2°C. NDVI falls to 0.12, 34% under baseline.' },
    { day: 3, kind: 'satellite', title: 'Water stagnation increases', text: 'The stagnation index is 28% above normal and drains are at 94% capacity.' },
    { day: 5, kind: 'field', title: 'Residents report problems', text: '12 reports of stagnant water, garbage and open drains across 5 spots.' },
    { day: 6, kind: 'alert', title: 'Response threshold passed', text: 'Four of five signals are elevated together. The index passes 65 and the ward is flagged.' },
  ],
  act: [
    { day: 7, kind: 'team', title: 'Interventions begin', text: 'Fogging, drain desilting and ASHA visits start in three sub-wards.' },
    { day: 14, kind: 'end', title: 'Risk reduced', text: '8 confirmed cases in this scenario.' },
  ],
  wait: [
    { day: 9, kind: 'hospital', title: 'Hospitals confirm cases', text: '47 confirmed cases arrive before anyone responds.' },
    { day: 14, kind: 'end', title: 'Outbreak spreads', text: 'More than 140 cases across three wards in this scenario.' },
  ],
};
export const at = (keys, d) => { for (let i = 1; i < keys.length; i++) if (d <= keys[i][0]) { const [a, x] = keys[i - 1]; const [b, y] = keys[i]; return x + ((y - x) * (d - a)) / (b - a); } return keys[keys.length - 1][1]; };
