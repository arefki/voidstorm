// VOIDSTORM — a neon arcade shooter. One rule: shoot the voidlings, don't let them
// touch you or cross the line. Shards charge your NOVA. Close kills pay double.
// All numbers live here so the whole game can be tuned from one file.

export const FIELD = {
  width: 1280,
  height: 720,
  /** Enemies that cross this line cost a life (a breach). */
  breachY: 690,
  /** The player ship never flies above this line. */
  playerCeilingY: 120,
};

export const PLAYER = {
  x: FIELD.width / 2,
  y: 640,
  radius: 14,
  speed: 500,
  fireInterval: 0.12,
  bulletSpeed: 780,
  lives: 3,
  invulnerableSeconds: 2.0,
  /** Nova charge gained per kill / per shard. */
  novaPerKill: 3,
  novaPerShard: 14,
  novaFull: 100,
};

/** Enemy kinds. speed is px/s before the wave multiplier; score is the base award. */
export const ENEMY_TYPES = {
  drifter: { hp: 1, speed: 56, score: 100, radius: 22, color: '#ff2e88', glow: '#ff7ab8', shape: 'triangle' },
  darter: { hp: 1, speed: 150, score: 150, radius: 18, color: '#ff9f1c', glow: '#ffc46b', shape: 'diamond' },
  splitter: { hp: 2, speed: 48, score: 200, radius: 28, color: '#ffe93c', glow: '#fff3a0', shape: 'hexagon' },
  weaver: { hp: 2, speed: 70, score: 250, radius: 24, color: '#ff3b30', glow: '#ff8a80', shape: 'square' },
  mite: { hp: 1, speed: 120, score: 50, radius: 12, color: '#ff6bd6', glow: '#ffa8e6', shape: 'triangle' },
};

export const BULLET = {
  playerRadius: 4,
  enemyRadius: 5,
  enemySpeed: 240,
};

export const SHARD = {
  radius: 8,
  fallSpeed: 90,
  score: 25,
  /** Chance an enemy drops a shard on death (splitters always drop two). */
  dropChance: 0.4,
};

export const SCORE = {
  /** Streak kills needed for each extra multiplier step (x2 at 8, x3 at 16, ...). */
  streakStep: 8,
  maxMultiplier: 5,
  /** Kills closer than this to the ship pay double (DANGER bonus). */
  dangerRange: 150,
  waveClearBonus: 100,
};

export const WAVES = {
  /** Enemies in wave N: base + perWave * N. */
  baseCount: 7,
  perWave: 2,
  /** Seconds between spawns at wave 1, shrinking per wave, floored. */
  spawnInterval: 1.15,
  spawnIntervalPerWave: 0.06,
  spawnIntervalMin: 0.32,
  /** Enemy speed multiplier: 1 + speedPerWave * (wave - 1). */
  speedPerWave: 0.07,
  /** Weaver aimed-shot interval at wave 1, shrinking per wave, floored. */
  weaverShotInterval: 2.8,
  weaverShotPerWave: 0.12,
  weaverShotMin: 1.6,
  /** Seconds of calm between waves. */
  intermission: 1.6,
};

export const COLORS = {
  background: '#05010f',
  nebulaA: '#1b0b3d',
  nebulaB: '#0b2a3d',
  player: '#22e6ff',
  playerGlow: '#9df3ff',
  playerBullet: '#ffffff',
  hud: '#e8fbff',
  hudDim: '#8fd8e8',
  gold: '#ffe93c',
  danger: '#ff3b30',
  line: '#ff3b30',
};

export const SCREENS = {
  title: 'title',
  play: 'play',
  over: 'over',
};
