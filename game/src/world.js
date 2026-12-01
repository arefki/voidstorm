// The world: one object holding the whole game, and the step that moves it forward.
// Screens: title → play → over → play again, with an instant restart. All rules live
// here: collisions, scoring, streaks, the danger bonus, shards, NOVA, breaches, lives.
// Nothing here draws — render.js reads this state — and nothing here touches the DOM
// except the best score, kept in localStorage when the browser allows it.

import { FIELD, PLAYER, SCORE, SCREENS, SHARD, WAVES } from './config.js';
import { makeRng } from './random.js';
import { createAudio, playEnemyShoot, playExplosion, playGameOver, playHit, playNova, playShard, playShoot, playWaveClear, toggleMute, unlockAudio, musicStep } from './audio.js';
import { addFlash, addShake, burst, createParticles, popup, ring, updateParticles } from './particles.js';
import { circlesHit, createBullets, fireEnemyBullet, updateBullets } from './bullets.js';
import { createPlayer, resetPlayer, spendNova, updatePlayer } from './player.js';
import { createEnemies, spawnEnemy, splitEnemy, sweepEnemies, updateEnemies } from './enemies.js';
import { createShards, dropShards, maybeDropShard, updateShards } from './shards.js';
import { createWaveDirector, startWave, updateWaveDirector } from './waves.js';
import { endStepInput, keyDown, keyPressed, mousePressed } from './input.js';

const BEST_KEY = 'voidstorm-best-score';

function loadBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const value = raw === null ? 0 : Number.parseInt(raw, 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private mode or no storage: the best score just lives for this session.
  }
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    screen: SCREENS.title,
    time: 0,
    score: 0,
    best: loadBest(),
    newBest: false,
    streak: 0,
    kills: 0,
    shotsFired: 0,
    paused: false,
    beatTimer: 0,
    banner: '',
    bannerTime: 0,
    deathReason: '',
    player: createPlayer(),
    enemies: createEnemies(),
    bullets: createBullets(),
    shards: createShards(),
    particles: createParticles(rng),
    director: createWaveDirector(),
    audio: createAudio(),
    titleDrifters: [],
  };
  seedTitleDrifters(world);
  return world;
}

function seedTitleDrifters(world) {
  world.titleDrifters = [];
  const kinds = ['drifter', 'darter', 'splitter', 'weaver'];
  for (let i = 0; i < 6; i += 1) {
    spawnEnemy(world.titleDrifters, world.rng, kinds[i % kinds.length], 120 + i * 190, 60 + (i % 3) * 150, 1);
  }
}

export function resetWorld(world, seed = 1) {
  const fresh = createWorld(seed);
  fresh.best = Math.max(world.best, world.score);
  Object.assign(world, fresh);
}

/** Start a run: fresh ship, fresh field, wave 1, score zero. Instant, no countdown. */
export function startGame(world) {
  resetPlayer(world.player);
  world.enemies = createEnemies();
  world.bullets = createBullets();
  world.shards = createShards();
  world.score = 0;
  world.streak = 0;
  world.kills = 0;
  world.shotsFired = 0;
  world.newBest = false;
  world.paused = false;
  world.deathReason = '';
  world.director = createWaveDirector();
  startWave(world.director, 1);
  world.screen = SCREENS.play;
  world.banner = 'WAVE 1';
  world.bannerTime = 1.6;
}

function multiplierFor(streak) {
  return Math.min(SCORE.maxMultiplier, 1 + Math.floor(streak / SCORE.streakStep));
}

function killEnemy(world, enemy, danger) {
  const mult = multiplierFor(world.streak);
  let points = enemy.score * mult;
  if (danger) points *= 2;
  world.score += points;
  world.streak += 1;
  world.kills += 1;
  world.player.nova = Math.min(PLAYER.novaFull, world.player.nova + PLAYER.novaPerKill);
  burst(world.particles, world.rng, enemy.x, enemy.y, enemy.color, enemy.kind === 'splitter' ? 22 : 14, 300);
  popup(world.particles, enemy.x, enemy.y - 10, danger ? `+${points} DANGER x2` : `+${points}`, danger ? '#ffe93c' : '#e8fbff');
  playExplosion(world.audio, enemy.kind === 'splitter' || enemy.kind === 'weaver');
  if (enemy.kind === 'splitter') {
    splitEnemy(world.enemies, world.rng, enemy, world.director.wave);
    dropShards(world.shards, world.rng, enemy.x, enemy.y, 2);
  } else {
    maybeDropShard(world.shards, world.rng, enemy.x, enemy.y);
  }
}

function loseLife(world, reason) {
  if (world.player.invulnerable > 0 || !world.player.alive) return;
  world.player.lives -= 1;
  world.streak = 0;
  world.player.invulnerable = PLAYER.invulnerableSeconds;
  world.deathReason = reason;
  addFlash(world.particles, 0.45);
  addShake(world.particles, 12);
  burst(world.particles, world.rng, world.player.x, world.player.y, '#22e6ff', 26, 340);
  playHit(world.audio);
  if (world.player.lives <= 0) {
    world.player.alive = false;
    world.screen = SCREENS.over;
    world.newBest = world.score > world.best;
    if (world.newBest) {
      world.best = world.score;
      saveBest(world.best);
    }
    burst(world.particles, world.rng, world.player.x, world.player.y, '#ff3b30', 40, 420);
    playGameOver(world.audio);
  }
}

function triggerNova(world) {
  if (!spendNova(world.player)) return;
  const cleared = world.bullets.enemy.length;
  world.bullets.enemy = [];
  let bonus = cleared * 5;
  for (const enemy of [...world.enemies]) {
    enemy.hp -= 2;
  }
  for (const dead of sweepEnemies(world.enemies)) {
    killEnemy(world, dead, false);
  }
  ring(world.particles, world.player.x, world.player.y, '#22e6ff', 520);
  ring(world.particles, world.player.x, world.player.y, '#ffffff', 380);
  addFlash(world.particles, 0.5);
  addShake(world.particles, 10);
  popup(world.particles, world.player.x, world.player.y - 40, bonus > 0 ? `NOVA! +${bonus}` : 'NOVA!', '#22e6ff');
  world.score += bonus;
  playNova(world.audio);
}

function stepTitle(world, input, dt) {
  updateParticles(world.particles, world.rng, dt, world.time);
  for (const drifter of world.titleDrifters) {
    drifter.y += drifter.vy * 0.4 * dt;
    drifter.x = drifter.baseX + Math.sin(world.time * 1.2 + drifter.phase) * 60;
    if (drifter.y > FIELD.height + 40) {
      drifter.y = -40;
      drifter.baseX = 80 + world.rng() * (FIELD.width - 160);
    }
  }
  if (keyPressed(input, 'Enter', 'Space') || mousePressed(input)) {
    unlockAudio(world.audio);
    startGame(world);
  }
}

function stepPlay(world, input, dt) {
  if (keyPressed(input, 'KeyP', 'Escape')) world.paused = !world.paused;
  if (world.paused) return;
  world.beatTimer += dt;
  if (world.beatTimer > 0.42) {
    world.beatTimer = 0;
    musicStep(world.audio, 0.42);
  }
  if (keyPressed(input, 'KeyB', 'ShiftLeft', 'ShiftRight')) triggerNova(world);

  const fired = updatePlayer(world.player, input, world.bullets, world.audio, playShoot, dt);
  if (fired === 'fire') world.shotsFired += 1;
  const enemyShots = updateEnemies(world.enemies, world.rng, world.player, world.director.wave, dt, world.time);
  for (const shot of enemyShots) {
    fireEnemyBullet(world.bullets, shot.x, shot.y, shot.vx, shot.vy);
    playEnemyShoot(world.audio);
  }
  if (updateWaveDirector(world.director, world.enemies, world.rng, dt)) {
    const bonus = SCORE.waveClearBonus * world.director.wave;
    world.score += bonus;
    popup(world.particles, FIELD.width / 2, 120, `WAVE BONUS +${bonus}`, '#ffe93c');
    playWaveClear(world.audio);
  }
  updateBullets(world.bullets, dt);
  world.shards = updateShards(world.shards, world.player, dt);
  updateParticles(world.particles, world.rng, dt, world.time);

  // Player bolts vs enemies: the first enemy a bolt touches takes the hit.
  for (const bullet of [...world.bullets.player]) {
    for (const enemy of world.enemies) {
      if (enemy.hp > 0 && circlesHit(bullet, enemy)) {
        bullet.y = -9999;
        enemy.hp -= 1;
        burst(world.particles, world.rng, bullet.x, bullet.y, '#ffffff', 4, 140);
        if (enemy.hp <= 0) {
          const dx = enemy.x - world.player.x;
          const dy = enemy.y - world.player.y;
          killEnemy(world, enemy, Math.hypot(dx, dy) < SCORE.dangerRange);
        }
        break;
      }
    }
  }
  world.bullets.player = world.bullets.player.filter((b) => b.y > -100);
  sweepEnemies(world.enemies);

  // Enemy orbs vs the ship.
  for (const bullet of [...world.bullets.enemy]) {
    if (world.player.alive && circlesHit(bullet, world.player)) {
      bullet.y = FIELD.height + 999;
      loseLife(world, 'SHOT DOWN');
    }
  }
  world.bullets.enemy = world.bullets.enemy.filter((b) => b.y < FIELD.height + 100);

  // Rams and breaches: touching the ship, or crossing the line, costs a life.
  for (const enemy of [...world.enemies]) {
    if (world.player.alive && circlesHit(enemy, world.player)) {
      enemy.hp = 0;
      burst(world.particles, world.rng, enemy.x, enemy.y, enemy.color, 18, 300);
      loseLife(world, 'RAMMED');
    } else if (enemy.y > FIELD.breachY) {
      enemy.hp = 0;
      world.banner = 'BREACH!';
      world.bannerTime = 1.2;
      loseLife(world, 'BREACH');
    }
  }
  sweepEnemies(world.enemies);

  // Shards vs the ship.
  for (const shard of [...world.shards]) {
    if (world.player.alive && circlesHit(shard, world.player)) {
      shard.y = FIELD.height + 999;
      world.score += SHARD.score;
      world.player.nova = Math.min(PLAYER.novaFull, world.player.nova + PLAYER.novaPerShard);
      popup(world.particles, shard.x, shard.y - 12, `+${SHARD.score}`, '#ffe93c');
      playShard(world.audio);
    }
  }
  world.shards = world.shards.filter((s) => s.y < FIELD.height + 100);

  if (world.director.bannerTime > 0) {
    world.banner = world.director.banner;
    world.bannerTime = world.director.bannerTime;
  } else if (world.bannerTime > 0) {
    world.bannerTime -= dt;
  }
}

function stepOver(world, input, dt) {
  updateParticles(world.particles, world.rng, dt, world.time);
  if (keyPressed(input, 'KeyR', 'Enter', 'Space') || mousePressed(input)) {
    unlockAudio(world.audio);
    startGame(world);
  }
}

/** Move the world one step. `dt` is seconds, already clamped by the loop. */
export function stepWorld(world, input, dt) {
  world.time += dt;
  if (keyPressed(input, 'KeyM')) toggleMute(world.audio);
  if (world.screen === SCREENS.title) stepTitle(world, input, dt);
  else if (world.screen === SCREENS.play) stepPlay(world, input, dt);
  else stepOver(world, input, dt);
  endStepInput(input);
}
