// Gobble Dash — a turkey escape game. Original code, written for
// make.fun's turkey-run-game-01 bounty. All art is drawn in code;
// all sounds are synthesized with WebAudio. No network requests.
export const W = 960;
export const H = 540;
export const GROUND_Y = 452;
export const PX_PER_M = 8;
export const GOAL_M = 1500;
export const STEP = 1 / 60;

export const TURKEY = {
  x: 210,
  w: 62,
  h: 54,
  slideH: 30,
  minX: 140,
  maxX: 360,
  jumpV: 860,
  jump2V: 780,
  gravity: 2600,
};

export const PLAYER_SPEED = { base: 270, ramp: 0.09, max: 560 };

export const SCREENS = { TITLE: 'title', PLAY: 'play', OVER: 'over', WIN: 'win' };

// Points and pickups.
export const SCORE = { corn: 10, feather: 50, heart: 0, meter: 1, winBonus: 500, lifeBonus: 100 };

// Farmer gap: 100 = far behind, 0 = caught. Hits pull him in.
export const FARMER = { start: 72, hitCost: 26, stumbleCost: 12, recover: 2.2, cornGain: 1.5 };

export const COLORS = {
  skyTop: '#ffcf8a',
  skyMid: '#ffd9a3',
  skyBot: '#ffe9c4',
  hillFar: '#c98d4e',
  hillNear: '#a86f38',
  ground: '#8a5a2b',
  grass: '#7fae4c',
  grassDark: '#6b9a3e',
  barn: '#a03d2d',
  barnRoof: '#7c2d20',
  fence: '#6e4a26',
  turkeyBody: '#8a5a2e',
  turkeyDark: '#6e4522',
  turkeyWing: '#a06a35',
  tailA: '#b4762f',
  tailB: '#8a4d1d',
  tailC: '#d9a441',
  wattle: '#d93a2b',
  beak: '#e8a13a',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9c27a',
  ovenBrick: '#9c4a34',
  ovenDark: '#6e2f20',
  fireA: '#ff8c1a',
  fireB: '#ffd23f',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#5a3a22',
  corn: '#f2c230',
  cornHusk: '#5da24a',
  feather: '#ffd94a',
  heart: '#e5484d',
  hudBg: 'rgba(40, 22, 8, 0.55)',
  hudText: '#fff6e0',
  titleBrown: '#5a3413',
};
