// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels of scrolling per metre of escape. 1000 m is the forest gate. */
export const PX_PER_METRE = 24;
export const GOAL_METRES = 1000;

export const TURKEY = {
  x: 300,
  width: 56,
  height: 64,
  jumpVelocity: -860,
  flapVelocity: -600,
  gravity: 2400,
  /** Pixels the hitbox shrinks on each side, so near-misses feel fair. */
  shrink: 7,
};

export const LIVES = 3;

/** The farmer's gap behind the turkey, in pixels. Gap 0 means caught. */
export const FARMER = {
  startGap: 210,
  maxGap: 300,
  /** Gap regained per second while the turkey runs clean. */
  pullAway: 9,
  /** Gap lost per second while the turkey is slowed in mud or gravy. */
  slowDrain: 26,
  /** Gap lost when the turkey stumbles on an obstacle. */
  stumbleLoss: 55,
  /** Gap lost per second while the turkey is stunned after a stumble. */
  stunDrain: 42,
  /** Gap gained by one successful haystack hide. */
  hideGain: 55,
  /** When the gap is above this, the farmer sprints to close back in. */
  chaseFrom: 265,
  chaseDrain: 22,
};

export const RUN = {
  baseSpeed: 265,
  speedPerStage: 26,
  speedPerSecond: 0.55,
  maxSpeed: 470,
  /** Seconds the turkey is stunned (slowed) after a stumble. */
  stunSeconds: 0.8,
  stunSpeedFactor: 0.55,
};

export const STAGES = [
  { name: 'The Farmyard', until: 350, sky: ['#f7b267', '#f4845f', '#e76f51'], banner: 'Run, Gobble, run!' },
  { name: 'The Barn', until: 650, sky: ['#8a5a3b', '#6b4226', '#4a2c17'], banner: 'Into the barn — keep moving!' },
  { name: 'The Kitchen', until: 1000, sky: ['#f4e3c2', '#e8c98f', '#d9a05b'], banner: 'The kitchen! The gate is close!' },
];

/** Spawn spacing in metres, per stage: later stages spawn denser. */
export const SPAWN = {
  minGap: [16, 14, 12],
  maxGap: [30, 26, 22],
  cornChance: 0.45,
  haystackChance: 0.16,
  pieChance: 0.1,
  featherChance: 0.07,
};

export const POINTS = { corn: 10, pie: 25, feather: 50, metre: 1 };

export const PALETTE = {
  // turkey
  turkeyBody: '#8a5a2b',
  turkeyBelly: '#c98d4b',
  turkeyHead: '#d9d9d9',
  turkeyBeak: '#e8a33c',
  turkeyWattle: '#e5534b',
  tail: ['#d2691e', '#e8a33c', '#c0392b', '#e07b39', '#b5651d'],
  leg: '#e8a33c',
  // farmer
  farmerShirt: '#c0392b',
  farmerOveralls: '#2e5fa3',
  farmerSkin: '#e8b88a',
  farmerHat: '#e8d27a',
  farmerBeard: '#8a8a8a',
  // hazards
  fence: '#7a4a26',
  hay: '#e8c33c',
  mud: '#6b4226',
  gravy: '#a0662c',
  ovenBody: '#8a8f98',
  ovenFire: ['#ff9d00', '#ff6b00', '#ffd23f'],
  knifeBlade: '#dfe6ee',
  knifeHandle: '#3b2f2f',
  // pickups
  corn: '#f2c94c',
  cornHusk: '#5da24a',
  pie: '#b5651d',
  feather: '#ffd23f',
  // ui
  panel: 'rgba(43, 24, 8, 0.82)',
  text: '#fff7e6',
  muted: '#e8d9b0',
  danger: '#ff5a3c',
  gold: '#ffd23f',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobbles-great-escape.best';
