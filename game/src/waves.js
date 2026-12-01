// The wave director: what shows up, when, and how hard the next wave hits. A wave is
// a quota of enemies released in formations on a timer; when the quota is spent and
// the field is empty, the wave is cleared, a bonus is paid, and after a short calm
// the next, faster wave begins. Difficulty is a straight line: more bodies, less
// time between them, faster falls, weavers shooting sooner.

import { WAVES } from './config.js';
import { spawnFormation } from './enemies.js';

export function createWaveDirector() {
  return {
    wave: 0,
    toSpawn: 0,
    spawnTimer: 0,
    intermission: 0,
    banner: '',
    bannerTime: 0,
    cleared: false,
  };
}

export function startWave(director, wave) {
  director.wave = wave;
  director.toSpawn = WAVES.baseCount + WAVES.perWave * wave;
  director.spawnTimer = 0.4;
  director.intermission = 0;
  director.banner = `WAVE ${wave}`;
  director.bannerTime = 1.6;
  director.cleared = false;
}

export function spawnIntervalFor(wave) {
  return Math.max(WAVES.spawnIntervalMin, WAVES.spawnInterval - WAVES.spawnIntervalPerWave * (wave - 1));
}

/**
 * Release formations while the quota lasts. Returns true on the step the wave's last
 * enemy is gone and the clear bonus is due — the world pays it and starts the next
 * wave after the intermission.
 */
export function updateWaveDirector(director, enemies, rng, dt) {
  if (director.bannerTime > 0) director.bannerTime -= dt;
  if (director.intermission > 0) {
    director.intermission -= dt;
    if (director.intermission <= 0) startWave(director, director.wave + 1);
    return false;
  }
  if (director.toSpawn > 0) {
    director.spawnTimer -= dt;
    if (director.spawnTimer <= 0) {
      director.spawnTimer = spawnIntervalFor(director.wave);
      const before = enemies.length;
      spawnFormation(enemies, rng, director.wave);
      director.toSpawn -= Math.max(1, enemies.length - before);
    }
    return false;
  }
  if (enemies.length === 0 && !director.cleared) {
    director.cleared = true;
    director.intermission = WAVES.intermission;
    director.banner = 'WAVE CLEARED';
    director.bannerTime = 1.6;
    return true;
  }
  return false;
}
