// CARVELIGHT sheet, teams, shot calls and rival skips: every number the game is tuned by.
export const VIEW = { w: 1280, h: 720 };
export const SHEET = {
  left: 56, right: 1224, top: 132, bottom: 588,
  hack: { x: 150, y: 360 },
  house: { x: 1012, y: 360 },
  hogX: 742, teeX: 1012, backX: 1162,
  rings: [118, 86, 52, 19],
};
export const STONE_R = 17;
export const ENDS_IN_MATCH = 4;
export const STONES_PER_TEAM = 8;
export const TEAMS = [
  { id: 0, name: 'YOU', stone: '#e63b4e', dark: '#8f1626', glow: '#37e0ff', river: 'rgba(55,224,255,' },
  { id: 1, name: 'RIVAL', stone: '#f5b921', dark: '#96690a', glow: '#ffb03a', river: 'rgba(255,176,58,' },
];
// Four shot calls: each one parks the weight needle in its band; the player still aims and trims.
export const SHOT_CALLS = [
  { key: '1', name: 'DRAW', weight: 0.52, blurb: 'curl it onto the button' },
  { key: '2', name: 'GUARD', weight: 0.40, blurb: 'park a shield up front' },
  { key: '3', name: 'FREEZE', weight: 0.55, blurb: 'kiss their shot stone' },
  { key: '4', name: 'TAKEOUT', weight: 0.86, blurb: 'smash their stone out' },
];
// Three rival skips: the same brain, steadier hands and braver calls as you climb.
export const RIVAL_SKIPS = [
  { key: '5', name: 'ROOKIE RUE', aimError: 0.016, weightError: 0.045, sweep: 0.35 },
  { key: '6', name: 'CLUB SKIP MARA', aimError: 0.008, weightError: 0.024, sweep: 0.65 },
  { key: '7', name: 'CHAMPION VESK', aimError: 0.0035, weightError: 0.011, sweep: 0.92 },
];
export const weightToSpeed = (weight) => 215 + weight * 360; // px/s off the hack
export const speedToWeight = (speed) => (speed - 215) / 360;
